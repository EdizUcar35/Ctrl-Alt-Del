"""Gerçek sağlayıcı ve geçici veritabanıyla ilk soru veya üç yanlış denemesi."""

import argparse
import asyncio
import tempfile
from pathlib import Path

import httpx

from . import agent, db, llm, repository
from .schemas import Chat, normalize


async def check(three_wrong=False):
    llm.settings()
    original = db.DB_PATH
    try:
        with tempfile.TemporaryDirectory() as folder:
            db.DB_PATH = str(Path(folder) / "smoke.db")
            db.init_db()
            repository.seed()
            async with httpx.AsyncClient() as client:
                await _exercise(client, three_wrong)
    finally:
        db.DB_PATH = original


async def _exercise(client, three_wrong):
    grade = repository.student(1)["grade"]
    token = None
    domains = set()
    for turn in range(4 if three_wrong else 1):
        chat = Chat(
            student_id=1,
            session_id=token,
            message="Bilmiyorum, açıklayamıyorum."
            if token
            else "Dirseğimin kaldıraç gibi çalışmasını anlatır mısın?",
        )
        pending = repository.pending(1, token) if token else None
        async with asyncio.timeout(150):
            events = [e async for e in agent.run(chat, client, pending, grade=grade)]
        calls = [e["name"] for e in events if e["type"] == "tool_call"]
        print("Tur", turn + 1, *calls)
        if turn:
            if calls[:2] != ["evaluate_answer", "update_profile"] or repository.pending(
                1, token
            ):
                raise llm.ModelError
            rows = repository.history(1)
            if [r["try_number"] for r in rows] != list(range(turn, 0, -1)) or any(
                r["correct"] != 0 for r in rows
            ):
                raise llm.ModelError
        if turn == 3:
            if events[-1]["type"] != "handoff" or len(domains) != 3:
                raise llm.ModelError
            print("Üç ayrı alan, üç yanlış kayıt ve öğretmene yönlendirme doğrulandı.")
            return
        if events[-1]["type"] != "check_question" or set(calls[-3:]) != {
            "get_profile",
            "retrieve_curriculum",
            "generate_check_question",
        }:
            raise llm.ModelError
        token = events[-1]["session_id"]
        question = repository.pending(1, token)
        if not question:
            raise llm.ModelError
        domains.add(normalize(question[0].analogy_domain))
    print("Başarılı. Gerçek model soru üretti ve geçici SQLite kaydı doğrulandı.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--three-wrong",
        action="store_true",
        help="Üç yanlış yanıtı da gerçek modelle değerlendir.",
    )
    try:
        asyncio.run(check(parser.parse_args().three_wrong))
    except llm.NotConfigured:
        raise SystemExit(
            "LLM_BASE_URL, LLM_MODEL ve LLM_API_KEY ayarlarını kontrol et."
        ) from None
    except (TimeoutError, llm.ModelError, agent.InvalidGeneration):
        raise SystemExit(
            "Model çağrısı veya beklenen ders akışı doğrulanamadı. Erişimi, kotayı ve araç desteğini kontrol et."
        ) from None
