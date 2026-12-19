"""Elle çalıştırılan, gerçek sağlayıcıyı kullanan, geçici veritabanlı demo testi."""

import asyncio
import tempfile
from pathlib import Path

import httpx

from . import agent, db, llm, repository
from .schemas import Chat


async def check():
    llm.settings()
    with tempfile.TemporaryDirectory() as folder:
        db.DB_PATH = str(Path(folder) / "smoke.db")
        db.init_db()
        repository.seed()
        chat = Chat(
            student_id=1, message="Dirseğimin kaldıraç gibi çalışmasını anlatır mısın?"
        )
        async with httpx.AsyncClient() as client:
            async with asyncio.timeout(150):
                async for event in agent.run(chat, client):
                    if event["type"] == "tool_call":
                        print("Araç", event["name"])
                    if event["type"] == "check_question" and repository.pending(
                        1, event["session_id"]
                    ):
                        print(
                            "Başarılı. Gerçek model soru üretti ve geçici SQLite kaydı doğrulandı."
                        )
                        return
    raise llm.ModelError


if __name__ == "__main__":
    try:
        asyncio.run(check())
    except llm.NotConfigured:
        raise SystemExit(
            "LLM_BASE_URL, LLM_MODEL ve LLM_API_KEY ayarlarını kontrol et."
        ) from None
    except (TimeoutError, llm.ModelError):
        raise SystemExit(
            "Model çağrısı başarısız. Erişimi, kotayı ve araç desteğini kontrol et."
        ) from None
