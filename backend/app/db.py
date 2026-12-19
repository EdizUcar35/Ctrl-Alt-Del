"""SQLite bağlantısı ve tablo kurulumu (ADR-0005)."""
import os
import sqlite3
from pathlib import Path

DB_PATH = os.getenv("DB_PATH", "/app/data/app.db")

SCHEMA = """
CREATE TABLE IF NOT EXISTS students (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    grade           INTEGER,
    interests       TEXT,          -- JSON liste: ["fizik", "futbol"]
    self_description TEXT,         -- öğrencinin kendini tanımlaması (tanı DEĞİL, ADR-0002)
    preferences     TEXT,          -- JSON: {"kisa_parcalar": true, "ornekle_basla": true}
    created_at      TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attempts (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id      INTEGER NOT NULL REFERENCES students(id),
    topic           TEXT NOT NULL,     -- ör. "iskelet sistemi"
    analogy_domain  TEXT,              -- ör. "basit makineler"
    explanation_len INTEGER,           -- anlatımın kelime sayısı
    try_number      INTEGER,           -- kaçıncı denemede
    correct         INTEGER,           -- 1 doğru, 0 yanlış
    created_at      TEXT DEFAULT CURRENT_TIMESTAMP
);
"""


def get_conn() -> sqlite3.Connection:
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")   # okuma/yazma çakışmalarını azaltır
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(SCHEMA)
