"""React sözleşmesi ve SSE aktarımı."""

import asyncio
import json
import logging
import os
from secrets import compare_digest
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Request
from fastapi.responses import JSONResponse, StreamingResponse

from . import agent, llm
from . import repository as repo
from .schemas import Chat, ProfilePatch, control_message, safety_message

CHAT_TIMEOUT = 150
router = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)
StudentId = Annotated[int, Path(gt=0, le=2147483647)]


@router.get("/students")
def students():
    return repo.students()


@router.get("/students/{student_id}")
def student(student_id: StudentId):
    profile = repo.student(student_id)
    if profile is None:
        raise HTTPException(404, "Öğrenci bulunamadı")
    return profile


@router.patch("/students/{student_id}")
def patch_student(student_id: StudentId, patch: ProfilePatch):
    profile = repo.student(student_id, patch)
    if profile is None:
        raise HTTPException(404, "Öğrenci bulunamadı")
    return profile


@router.get("/students/{student_id}/history")
def private_history(student_id: StudentId, request: Request):
    # Sınıf ekranı yalnızca toplu özet alır. Bireysel ölçümler varsayılan olarak kapalı.
    secret = os.getenv("HISTORY_API_KEY", "").strip()
    if len(secret) < 32:
        raise HTTPException(404, "Kullanılamıyor")
    supplied = request.headers.get("authorization", "")
    if not compare_digest(supplied.encode(), f"Bearer {secret}".encode()):
        raise HTTPException(403, "Erişim reddedildi")
    student(student_id)
    return JSONResponse(repo.history(student_id), headers={"Cache-Control": "no-store"})


@router.get("/teacher/summary")
def teacher_summary():
    return repo.summary()


def event(kind, **fields):
    return frame({"type": kind, **fields})


def frame(data):
    return "data: " + json.dumps(data, ensure_ascii=False) + "\n\n"


async def stream(chat, request, pending, grade):
    notice = safety_message(chat.message)
    if not notice and control_message(chat.message):
        notice = "Lütfen yalnızca ders konunu veya soruya kendi cevabını yaz."
    if notice:
        yield event("safety", text=notice)
        yield event("done")
        return

    try:
        async with asyncio.timeout(CHAT_TIMEOUT):
            async with request.app.state.slots:
                async for action in agent.run(
                    chat, request.app.state.client, pending, grade=grade
                ):
                    yield frame(action)
    except llm.NotConfigured:
        logger.warning("model_not_configured")
        notice = "Model bağlantısı henüz yapılandırılmadı. Lütfen öğretmenine bildir."
    except repo.AlreadyAnswered:
        notice = "Bu soru zaten yanıtlandı. Yeni konu ile tekrar başlayabilirsin."
    except agent.InvalidGeneration:
        notice = "Ders içeriği doğrulanamadı. Yeni konu ile tekrar dene."
    except TimeoutError:
        logger.warning("chat_timeout seconds=%d", CHAT_TIMEOUT)
        notice = "Yanıt süresi doldu. Yeni konu ile tekrar dene."
    except llm.ModelError:
        notice = "Model şu anda yanıt veremiyor. Biraz sonra Yeni konu ile tekrar dene."
    except Exception as exc:  # noqa: BLE001 - SSE başladıktan sonra hatayı güvenli bir olayla bitir.
        logger.error("Chat failed (%s)", type(exc).__name__)
        notice = "Ders tamamlanamadı. Yeni konu ile tekrar dene."
    if notice:
        yield event("error", message=notice)
    yield event("done")


@router.post(
    "/chat",
    response_class=StreamingResponse,
    responses={200: {"content": {"text/event-stream": {"schema": {"type": "string"}}}}},
)
def chat_endpoint(chat: Chat, request: Request):
    grade = student(chat.student_id)["grade"]
    pending = None
    if chat.session_id and not safety_message(chat.message):
        pending = repo.pending(chat.student_id, chat.session_id)
        if not pending:
            raise HTTPException(
                404, "Aktif soru bulunamadı. Yeni konu ile tekrar başla."
            )
    return StreamingResponse(
        stream(chat, request, pending, grade),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )
