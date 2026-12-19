"""FastAPI başlangıcı ve herkese açık sağlık kontrolü."""

import asyncio
import logging
import sqlite3
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .db import get_conn, has_tables, init_db
from .limits import RequestLimits
from .repository import seed
from .routes import router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    seed()
    app.state.slots = asyncio.Semaphore(6)
    async with httpx.AsyncClient() as client:
        app.state.client = client
        yield


app = FastAPI(title="Ctrl Alt Del API", lifespan=lifespan)
app.add_middleware(RequestLimits)
app.include_router(router)


@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    # FastAPI'nin varsayılan hata yanıtı kullanıcı girdisini geri yansıtabilir.
    return JSONResponse({"detail": "Geçersiz veri"}, status_code=422)


@app.exception_handler(sqlite3.Error)
@app.exception_handler(OSError)
async def storage_failure(request, exc):
    logger.warning("Storage unavailable (%s)", type(exc).__name__)
    return JSONResponse({"detail": "Service unavailable"}, status_code=503)


@app.get("/api/health")
def health():
    try:
        with get_conn() as conn:
            ready = has_tables(conn, "students", "attempts", "questions")
    except (sqlite3.Error, OSError) as exc:
        # SQL, dosya yolu ve bağlantı ayrıntılarını istemciye göndermeyiz.
        logger.warning("Database check failed (%s)", type(exc).__name__)
        ready = False
    if not ready:
        raise HTTPException(status_code=503, detail="Service unavailable")
    return {"status": "ok", "db": "ok"}
