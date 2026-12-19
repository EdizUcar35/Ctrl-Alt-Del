"""SQLite bağlantısı ve tablo kurulumu (ADR-0005)."""

import os
import sqlite3
from collections.abc import Iterator
from contextlib import closing, contextmanager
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


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    """Başarıda commit, hatada rollback ve her durumda bağlantıyı kapat."""
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    # Docker sağlık kontrolü 5 saniyede zaman aşımına uğrar.
    with closing(sqlite3.connect(DB_PATH, timeout=2)) as conn:
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys=ON")
        with conn:
            yield conn


def init_db() -> None:
    with get_conn() as conn:
        # WAL dosyada kalıcıdır. Her istekte tekrar kip değiştirmeyiz.
        conn.execute("PRAGMA journal_mode=WAL")
        conn.executescript(SCHEMA)
        # Eski kurulumlarda CREATE TABLE tek başına sütun eklemez.
        conn.execute("BEGIN IMMEDIATE")
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(attempts)")}
        if "concept" not in columns:
            conn.execute("ALTER TABLE attempts ADD COLUMN concept TEXT")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS questions (
                token TEXT PRIMARY KEY,
                student_id INTEGER NOT NULL REFERENCES students(id),
                lesson TEXT NOT NULL,
                try_number INTEGER NOT NULL,
                domains TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute(
            "CREATE INDEX IF NOT EXISTS attempts_student ON attempts(student_id, id)"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS questions_time ON questions(created_at)"
        )
        conn.execute(
            "DELETE FROM questions WHERE created_at <= datetime('now','-1 day')"
        )


def has_tables(conn: sqlite3.Connection, *names: str) -> bool:
    """Tablo adlarını SQL koduna katmadan şema kayıtlarını kontrol et."""
    return all(
        conn.execute(
            "SELECT 1 FROM sqlite_schema WHERE type='table' AND name=?", (name,)
        ).fetchone()
        is not None
        for name in names
    )
