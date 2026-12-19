"""retrieve_curriculum aracının veri tarafı (ADR-0007).

Küçük, yerel bir müfredat dosyasından konu bulur. Kişi A bunu agent'ın tool'u olarak bağlar.
"""
import json
from pathlib import Path

_PATH = Path(__file__).parent / "data" / "curriculum.json"
_TOPICS = json.loads(_PATH.read_text(encoding="utf-8"))["topics"]


def _norm(s: str) -> str:
    return s.lower().replace("ı", "i").replace("İ", "i")


def retrieve_curriculum(query: str) -> dict | None:
    """Sorgudaki kelimelerle en çok eşleşen konuyu döndürür, eşleşme yoksa None."""
    q = _norm(query)
    best, best_score = None, 0
    for topic in _TOPICS:
        score = sum(1 for kw in topic["anahtar_kelimeler"] if _norm(kw) in q)
        if _norm(topic["baslik"]) in q or topic["id"] in q:
            score += 5
        if score > best_score:
            best, best_score = topic, score
    return best


def list_topics() -> list[dict]:
    return [{"id": t["id"], "baslik": t["baslik"], "ders": t["ders"]} for t in _TOPICS]
