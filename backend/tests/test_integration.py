"""Uçtan uca API testleri. Yalnızca model sağlayıcısının HTTP sınırı taklit edilir."""

import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app import db, main
from app import repository as repo
from app.limits import RequestLimits

CONCEPT = "Eklem çeşitleri"


def call(name, **args):
    return {
        "id": "id_" + name,
        "type": "function",
        "function": {"name": name, "arguments": json.dumps(args)},
    }


def lesson(domain):
    return call(
        "generate_check_question",
        concept=CONCEPT,
        analogy_domain=domain,
        text="Bir robot kolunun menteşesi gibi dirsek de açılıp kapanır.",
        limit="Canlı eklemler metalden oluşmaz.",
        question="Dirsek hareketli midir?",
        rubric="Gizli değerlendirme ölçütü",
    )


def start(domain):
    return [[call("retrieve_curriculum"), call("get_profile")], [lesson(domain)]]


def answer(correct):
    return [
        [call("evaluate_answer", correct=correct, note="Örnek değerlendirme.")],
        [call("update_profile")],
    ]


class IntegrationTests(unittest.TestCase):
    def setUp(self):
        temp = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.object(db, "DB_PATH", str(Path(temp) / "app.db")))
        self.enterContext(
            patch.dict(
                os.environ,
                {
                    "LLM_BASE_URL": "https://model.invalid/v1",
                    "LLM_API_KEY": "test-only",
                    "LLM_MODEL": "test",
                },
            )
        )
        self.client = self.enterContext(TestClient(main.app))
        self.responses = []
        self.requests = []

        async def post(url, **options):
            self.assertEqual(url, "https://model.invalid/v1/chat/completions")
            self.requests.append(json.loads(json.dumps(options["json"])))
            if not self.responses:
                return httpx.Response(401, text="secret error")
            message = {"role": "assistant", "tool_calls": self.responses.pop(0)}
            return httpx.Response(200, json={"choices": [{"message": message}]})

        self.enterContext(patch.object(main.app.state.client, "post", post))

    def chat(self, token=None, text="Eklemler", student=1):
        response = self.client.post(
            "/api/chat",
            json={"student_id": student, "session_id": token, "message": text},
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertIn("text/event-stream", response.headers["content-type"])
        self.assertNotIn("Gizli değerlendirme", response.text)
        events = [json.loads(line[6:]) for line in response.text.split("\n\n") if line]
        self.assertEqual(events[-1]["type"], "done")
        return events

    def test_wrong_retry_correct_and_memory(self):
        self.responses = (
            start("fizik") + answer(False) + start("robotik") + answer(True)
        )
        first = self.chat()
        self.assertEqual(first[-2]["type"], "check_question")
        token = first[-2]["session_id"]
        retry = self.chat(token, "hayır")
        self.assertEqual(retry[-3]["analogy_domain"], "robotik")
        self.assertFalse(next(e for e in retry if e["type"] == "evaluation")["correct"])
        final = self.chat(retry[-2]["session_id"], "evet")
        self.assertTrue(final[-2]["correct"])
        summary = self.client.get("/api/teacher/summary").json()
        self.assertEqual(summary["weak_concepts"], [{"concept": CONCEPT, "wrong": 1}])
        self.assertEqual(summary["by_length"][0]["rate"], 0.5)
        self.assertEqual(len(summary["by_analogy"]), 2)
        self.assertEqual(repo.get_profile(1)["recent"][0]["analogy_domain"], "robotik")
        self.assertFalse(repo.get_profile(2)["recent"])
        self.assertNotIn("Deniz", json.dumps(self.requests))
        self.assertEqual(self.requests[1]["messages"][-1]["role"], "tool")

    def test_handoff_after_three_misses(self):
        for domain in ("fizik", "robotik", "basit makineler"):
            self.responses += start(domain) + answer(False)
        events = self.chat()
        for _ in range(3):
            events = self.chat(events[-2]["session_id"], "hayır")
        self.assertEqual(events[-2]["type"], "handoff")
        self.assertEqual(len(repo.get_profile(1)["recent"]), 3)

    def test_no_cross_student_or_replay(self):
        self.responses = start("robotik") + answer(True)
        token = self.chat()[-2]["session_id"]
        data = {"student_id": 2, "session_id": token, "message": "cevap"}
        self.assertEqual(self.client.post("/api/chat", json=data).status_code, 404)
        self.chat(token, "evet")
        data["student_id"] = 1
        self.assertEqual(self.client.post("/api/chat", json=data).status_code, 404)
        with self.assertRaises(repo.AlreadyAnswered):
            repo.update_profile(1, token, False)

    def test_domain_cannot_repeat(self):
        self.responses = (
            start("fizik") + answer(False) + start("fizik") + [[lesson("robotik")]]
        )
        token = self.chat()[-2]["session_id"]
        self.assertEqual(self.chat(token, "hayır")[-3]["analogy_domain"], "robotik")

    def test_transport_errors_are_private(self):
        events = self.chat()
        self.assertEqual(events[-3]["type"], "error")
        self.assertNotIn("secret error", str(events))
        self.assertNotIn("test-only", str(events))
        self.assertFalse(repo.summary()["by_analogy"])

    def test_no_key_no_fake_lesson(self):
        with patch.dict(os.environ, LLM_API_KEY=""):
            self.assertEqual(
                [e["type"] for e in self.chat()], ["error", "handoff", "done"]
            )
        self.assertFalse(self.requests)

    def test_safety_before_provider(self):
        for text in (
            "kendime zarar vermek istiyorum",
            "DEHB tanım var",
            "ilaç kullanıyorum",
        ):
            self.assertEqual(self.chat(text=text)[0]["type"], "safety")
        self.assertFalse(self.requests)

    def test_invalid_tool_and_loop_limit(self):
        self.responses = [[call("update_profile")]]
        self.assertEqual(self.chat()[-3]["type"], "error")
        self.responses = [[call("get_profile", student_id=2)]] * 10
        self.chat()
        self.assertEqual(len(self.responses), 2)
        self.assertFalse(repo.summary()["by_length"])

    def test_profiles_and_preferences(self):
        profiles = self.client.get("/api/students").json()
        self.assertEqual(len(profiles), 3)
        self.assertTrue(profiles[1]["preferences"]["sesli_okunsun"])
        self.assertEqual(profiles[0]["grade"], 11)
        self.assertTrue(repo.get_profile(3)["preferences"]["ozetle_bitir"])
        url = "/api/students/1"
        result = self.client.patch(
            url,
            json={
                "interests": ["Müzik", "Müzik"],
                "preferences": {"sesli_okunsun": True},
            },
        )
        self.assertEqual(result.status_code, 200)
        repo.seed()
        updated = self.client.get(url).json()
        self.assertEqual(updated["interests"], ["Müzik"])
        self.assertTrue(updated["preferences"]["ornekle_basla"])
        self.assertTrue(updated["preferences"]["sesli_okunsun"])
        self.assertNotIn("self_description", updated)
        self.assertEqual(self.client.get("/api/students/999").status_code, 404)

    def test_invalid_data(self):
        for data in (
            {"grade": 10},
            {"interests": ["DEHB"]},
            {"preferences": {"bad": True}},
            {"interests": ["a" * 100]},
            {"preferences": None},
        ):
            result = self.client.patch("/api/students/1", json=data)
            self.assertEqual(result.status_code, 422)
            self.assertNotIn("DEHB", result.text)
        self.assertEqual(
            self.client.post(
                "/api/chat", json={"student_id": 1, "message": " "}
            ).status_code,
            422,
        )
        self.assertEqual(self.client.post("/api/chat", content="x").status_code, 415)
        self.assertEqual(
            self.client.post("/api/chat", json={"message": "x" * 17000}).status_code,
            413,
        )
        self.assertEqual(
            self.client.post(
                "/api/chat", json={}, headers={"Sec-Fetch-Site": "cross-site"}
            ).status_code,
            403,
        )

    def test_rate_limit(self):
        # Kendi sayaç örneğiyle diğer testlerin kotasını tüketme.
        client = self.enterContext(TestClient(RequestLimits(FastAPI())))
        for _ in range(60):
            client.post("/unknown", json={})
        self.assertEqual(client.post("/unknown", json={}).status_code, 429)

    def test_migration(self):
        with db.get_conn() as conn:
            conn.execute("ALTER TABLE attempts DROP COLUMN concept")
            conn.execute(
                "INSERT INTO attempts(student_id,topic,correct) VALUES(1,'test',1)"
            )
        db.init_db()
        with db.get_conn() as conn:
            self.assertIsNone(
                conn.execute("SELECT concept FROM attempts").fetchone()[0]
            )

    def test_private_history_disabled_by_default(self):
        url = "/api/students/1/history"
        with patch.dict(os.environ, HISTORY_API_KEY=""):
            self.assertEqual(self.client.get(url).status_code, 404)
        with patch.dict(os.environ, HISTORY_API_KEY="x" * 32):
            self.assertEqual(self.client.get(url).status_code, 403)
            headers = {"Authorization": "Bearer " + "x" * 32}
            self.assertEqual(self.client.get(url, headers=headers).json(), [])

    def test_expired_session(self):
        self.responses = start("robotik")
        token = self.chat()[-2]["session_id"]
        with db.get_conn() as conn:
            conn.execute("UPDATE questions SET created_at=datetime('now','-2 days')")
        self.assertIsNone(repo.pending(1, token))
        self.assertEqual(self.chat(token, "çok kötüyüm")[0]["type"], "safety")

    def test_80_word_boundary(self):
        with db.get_conn() as conn:
            conn.executemany(
                "INSERT INTO attempts(student_id,topic,explanation_len,correct) VALUES(1,?,?,?)",
                [(repo.TOPIC, 79, 0), (repo.TOPIC, 80, 1)],
            )
        rows = repo.summary()["by_length"]
        self.assertEqual([r["rate"] for r in rows], [0, 1])
