"""SQLite üzerinde kısa işlemler. Model çağrılırken bağlantı açık kalmaz."""

import json
from pathlib import Path
from secrets import token_hex

from .db import get_conn
from .schemas import Lesson, Preferences, ProfilePatch

TOPIC = "İskelet sistemi"
SEED_FILE = Path(__file__).with_name("data") / "seed_students.json"


def _preferences(data):
    data = dict(data)
    if "sesli_okuma" in data:
        data.setdefault("sesli_okunsun", data.pop("sesli_okuma"))
    # Kaynakta arayüzün henüz düzenlemediği "ozetle_bitir" de bulunabilir.
    return Preferences.model_validate(
        {k: v for k, v in data.items() if k in Preferences.model_fields}
    )


def seed():
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE")
        if conn.execute("SELECT 1 FROM students LIMIT 1").fetchone():
            return
        for item in json.loads(SEED_FILE.read_text(encoding="utf-8")):
            conn.execute(
                "INSERT INTO students(name,grade,interests,self_description,preferences) VALUES (?,?,?,?,?)",
                (
                    item["name"],
                    item["grade"],
                    json.dumps(item["interests"]),
                    item["self_description"],
                    json.dumps(item["preferences"]),
                ),
            )


def _profile(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "grade": row["grade"],
        "interests": json.loads(row["interests"] or "[]"),
        "preferences": _preferences(
            json.loads(row["preferences"] or "{}")
        ).model_dump(),
    }


def students():
    with get_conn() as conn:
        return [
            _profile(row) for row in conn.execute("SELECT * FROM students ORDER BY id")
        ]


def student(student_id: int, patch: ProfilePatch | None = None):
    with get_conn() as conn:
        if patch:
            conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT * FROM students WHERE id=?", (student_id,)
        ).fetchone()
        if not row:
            return None
        data = _profile(row)
        if patch:
            if patch.interests is not None:
                data["interests"] = list(dict.fromkeys(patch.interests))
            if patch.preferences:
                data["preferences"].update(
                    patch.preferences.model_dump(exclude_unset=True)
                )
            prefs = json.loads(row["preferences"] or "{}")
            prefs.pop("sesli_okuma", None)
            prefs.update(data["preferences"])
            conn.execute(
                "UPDATE students SET interests=?,preferences=? WHERE id=?",
                (json.dumps(data["interests"]), json.dumps(prefs), student_id),
            )
        return data


def get_profile(student_id):
    with get_conn() as conn:
        conn.execute("BEGIN")
        row = conn.execute(
            "SELECT * FROM students WHERE id=?", (student_id,)
        ).fetchone()
        profile = _profile(row)
        if json.loads(row["preferences"] or "{}").get("ozetle_bitir") is True:
            profile["preferences"]["ozetle_bitir"] = True
        recent = conn.execute(
            """
            SELECT concept, analogy_domain, correct, explanation_len
            FROM attempts WHERE student_id=? AND topic=? ORDER BY id DESC LIMIT 8
        """,
            (student_id, TOPIC),
        ).fetchall()
    return {
        "grade": profile["grade"],
        "interests": profile["interests"],
        "preferences": profile["preferences"],
        "recent": [dict(r) for r in recent],
    }


def save_question(student_id, lesson: Lesson, domains):
    token = token_hex(16)
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM questions WHERE created_at <= datetime('now','-1 day')"
        )
        conn.execute(
            """
            INSERT INTO questions(token,student_id,lesson,try_number,domains)
            VALUES (?,?,?,?,?)
        """,
            (
                token,
                student_id,
                lesson.model_dump_json(),
                len(domains) + 1,
                json.dumps([*domains, lesson.analogy_domain]),
            ),
        )
    return token


def pending(student_id, token):
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT * FROM questions WHERE student_id=? AND token=?
            AND created_at > datetime('now','-1 day')
        """,
            (student_id, token),
        ).fetchone()
    if row:
        return Lesson.model_validate_json(row["lesson"]), json.loads(row["domains"])
    return None


class AlreadyAnswered(Exception):
    pass


def update_profile(student_id, token, correct):
    # Tek işlemde tüket ve kaydet. İkinci istek aynı soruyu tekrar puanlayamaz.
    with get_conn() as conn:
        row = conn.execute(
            """
            DELETE FROM questions WHERE token=? AND student_id=?
            AND created_at > datetime('now','-1 day') RETURNING lesson, try_number
        """,
            (token, student_id),
        ).fetchone()
        if not row:
            raise AlreadyAnswered
        lesson = Lesson.model_validate_json(row["lesson"])
        conn.execute(
            """
            INSERT INTO attempts(student_id,topic,concept,analogy_domain,
                                 explanation_len,try_number,correct)
            VALUES(?,?,?,?,?,?,?)
        """,
            (
                student_id,
                TOPIC,
                lesson.concept,
                lesson.analogy_domain,
                len(lesson.text.split()),
                row["try_number"],
                int(correct),
            ),
        )


def summary():
    with get_conn() as conn:
        # Üç grafik aynı veri anını görsün.
        conn.execute("BEGIN")
        domains = conn.execute("""
            SELECT analogy_domain AS domain, AVG(correct) AS rate, COUNT(*) AS n
            FROM attempts WHERE correct IN (0,1) AND analogy_domain IS NOT NULL
            GROUP BY analogy_domain ORDER BY n DESC, domain
        """).fetchall()
        lengths = conn.execute("""
            SELECT CASE WHEN explanation_len < 80 THEN 'kısa (<80 kelime)'
                        ELSE 'uzun (80+)' END AS bucket, AVG(correct) AS rate, COUNT(*) AS n
            FROM attempts WHERE correct IN (0,1) AND explanation_len IS NOT NULL
            GROUP BY bucket ORDER BY bucket
        """).fetchall()
        weak = conn.execute("""
            SELECT concept, COUNT(*) AS wrong FROM attempts
            WHERE correct=0 AND concept IS NOT NULL GROUP BY concept ORDER BY wrong DESC, concept
        """).fetchall()
    return {
        "by_analogy": [dict(r) for r in domains],
        "by_length": [dict(r) for r in lengths],
        "weak_concepts": [dict(r) for r in weak],
    }


def history(student_id):
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT topic, concept, analogy_domain, explanation_len, try_number, correct, created_at
            FROM attempts WHERE student_id=? ORDER BY id DESC LIMIT 50
        """,
            (student_id,),
        ).fetchall()
    return [dict(row) for row in rows]
