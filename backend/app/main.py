"""FastAPI başlangıcı ve herkese açık sağlık kontrolü."""
import logging
import sqlite3
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException

from .db import get_conn, has_tables, init_db

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Ctrl Alt Del API", lifespan=lifespan)


@app.get("/api/health")
def health():
    try:
        with get_conn() as conn:
            ready = has_tables(conn, "students", "attempts")
    except (sqlite3.Error, OSError) as exc:
        # SQL, dosya yolu ve bağlantı ayrıntılarını istemciye göndermeyiz.
        logger.warning("Database check failed (%s)", type(exc).__name__)
        ready = False
    if not ready:
        raise HTTPException(status_code=503, detail="Service unavailable")
    return {"status": "ok", "db": "ok"}
