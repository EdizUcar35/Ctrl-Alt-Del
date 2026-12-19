"""Çalışan sunucuya veya geliştiricinin veritabanına erişmeyen testler."""

import asyncio
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app import db, main


async def request(path="/api/health", method="GET"):
    """FastAPI'nin ASGI arayüzünü ağ bağlantısı açmadan çağır."""
    messages = []

    async def send(message):
        messages.append(message)

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    scope = {
        "type": "http",
        "http_version": "1.1",
        "method": method,
        "scheme": "http",
        "path": path,
        "query_string": b"",
        "headers": [],
    }
    await main.app(scope, receive, send)
    body = b"".join(m.get("body", b"") for m in messages)
    return messages[0]["status"], json.loads(body)


class BackendTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        path = str(Path(folder.name) / "data" / "test.db")
        self.enterContext(patch.object(db, "DB_PATH", path))
        db.init_db()

    def test_health_discloses_only_status(self):
        with db.get_conn() as conn:
            conn.execute("INSERT INTO students(name) VALUES (?)", ("Test",))
        self.assertEqual(asyncio.run(request()), (200, {"status": "ok", "db": "ok"}))

    def test_health_rejects_post(self):
        self.assertEqual(asyncio.run(request(method="POST"))[0], 405)

    def test_internal_files_are_not_api_routes(self):
        for path in ("/.env", "/data/app.db", "/app/db.py"):
            with self.subTest(path=path):
                self.assertEqual(asyncio.run(request(path))[0], 404)

    def test_missing_table_returns_503(self):
        with db.get_conn() as conn:
            conn.execute("ALTER TABLE attempts RENAME TO old_attempts")
        self.assertEqual(
            asyncio.run(request()), (503, {"detail": "Service unavailable"})
        )

    def test_storage_errors_are_private(self):
        for error in (
            sqlite3.OperationalError("private.db"),
            PermissionError("private.db"),
        ):
            with (
                self.subTest(error=type(error).__name__),
                patch.object(main, "get_conn", side_effect=error),
                self.assertLogs(main.logger, level="WARNING") as logs,
            ):
                self.assertEqual(
                    asyncio.run(request()), (503, {"detail": "Service unavailable"})
                )
                self.assertNotIn("private.db", str(logs.output))

    def test_bound_values_are_literal(self):
        with db.get_conn() as conn:
            self.assertFalse(db.has_tables(conn, "students", "O'Brien"))
            self.assertTrue(db.has_tables(conn, "students", "attempts"))

    def test_init_is_repeatable_and_preserves_data(self):
        with db.get_conn() as conn:
            conn.execute("INSERT INTO students(name) VALUES (?)", ("O'Brien",))
        db.init_db()
        with db.get_conn() as conn:
            self.assertEqual(
                conn.execute("SELECT name FROM students").fetchone()[0], "O'Brien"
            )
            self.assertEqual(conn.execute("PRAGMA journal_mode").fetchone()[0], "wal")

    def test_foreign_keys_enforced(self):
        with self.assertRaises(sqlite3.IntegrityError), db.get_conn() as conn:
            conn.execute(
                "INSERT INTO attempts(student_id, topic) VALUES (?, ?)", (1, "test")
            )

    def test_rollback_and_close_after_error(self):
        with self.assertRaises(ValueError), db.get_conn() as conn:
            conn.execute("INSERT INTO students(name) VALUES (?)", ("Test",))
            raise ValueError("cancel")
        with self.assertRaises(sqlite3.ProgrammingError):
            conn.execute("SELECT 1")
        with db.get_conn() as fresh:
            self.assertIsNone(fresh.execute("SELECT id FROM students").fetchone())

    def test_connection_closed_after_success(self):
        with db.get_conn() as conn:
            conn.execute("SELECT 1")
        with self.assertRaises(sqlite3.ProgrammingError):
            conn.execute("SELECT 1")
