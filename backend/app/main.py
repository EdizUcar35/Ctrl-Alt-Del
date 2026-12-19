"""Backend giriş noktası. Kişi A agent döngüsünü buraya ekleyecek.

Şimdilik yalnızca deploy'un çalıştığını kanıtlayan /api/health var.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI

from .db import get_conn, init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Ctrl Alt Del API", lifespan=lifespan)


@app.get("/api/health")
def health():
    with get_conn() as conn:
        students = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
    return {"status": "ok", "db": "ok", "students": students}
