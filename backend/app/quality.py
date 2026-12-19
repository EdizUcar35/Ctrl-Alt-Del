"""Ders araçlarının çıktısını öğrenciye göndermeden önce denetle."""

import re
from difflib import SequenceMatcher

from .schemas import Evaluation, Lesson, normalize


class LessonIssue(ValueError):
    """Modelin bir sonraki denemede düzeltebileceği içerik sorunu."""


def _words(text):
    return " ".join(re.findall(r"\w+", normalize(text)))


def _repeats(question, text):
    question = _words(question)
    if not question:
        return True
    # Tek bir cümleyi uzun bir anlatımdan kopyalamak da tekrar sayılır.
    for part in [text, *re.split(r"[.!?;\n]", text)]:
        candidate = _words(part)
        if (
            candidate
            and SequenceMatcher(None, candidate, question, autojunk=False).ratio()
            >= 0.80
        ):
            return True
    return False


def validate_lesson(lesson: Lesson, previous: Lesson | None):
    if "?" in lesson.text or _repeats(lesson.question, lesson.text):
        raise LessonIssue(
            "text alanında soru sormadan benzetmeyi ve nedenini açıkla. "
            "question için anlatımdan farklı bir olay seç ve öğrenciden gerekçe iste."
        )
    if re.search(r"\b(?:mi|mu|mü)(?:dir|dur|dür)?$", _words(lesson.question)):
        raise LessonIssue("Evet/hayır yerine farklı bir olayda sonucu ve nedenini sor.")
    if previous and _repeats(lesson.question, previous.question):
        raise LessonIssue(
            "Önceki soruyu tekrarlama. Aynı kavramı yeni bir durumda sınayan soru yaz."
        )
    if previous and _repeats(lesson.text, previous.text):
        raise LessonIssue(
            "Yeni ilgi alanını anlatımın içinde kullanarak benzetmeyi baştan kur."
        )
    if re.search(
        r"yer verilm|yer verm(?:ez|iyor)|değinilm|bahsedilm|anlatilmadi|anlatilmiyor|"
        r"ele alinma|ele alinmi|söz edilme|yer alma|yer almiyor",
        normalize(lesson.limit),
    ):
        raise LessonIssue(
            "limit alanında anlatımda nelerin atlandığını söyleme. "
            "Benzetmedeki nesne ile gerçek biyolojik yapı arasındaki somut farkı yaz."
        )


# Yalnızca açık iddialar için ek kontrol. Açıklamanın kaynağı müfredattır.
# Anahtarlar veri dosyasındaki iddiaların başlangıcıdır, dizi sırasına bağlı değildir.
_CLAIMS = {
    "kaslar": r"\bkas(?:lar)?\s+(?:kemik\w*\s+|kemiği\s+)?(?:hem\s+)?(?:iter|itiyor|itebilir|iterek|itmektedir)\b",
    "kemikler": r"\bkemik(?:ler)?\s+(?:bir\s+)?cansiz(?:dir|lar)?\b",
    "tendon": r"\btendon(?:lar)?\s+kemi[kğ]\w*\s+kemi[kğ]\w*\s+bağla(?:r|yor|yabilir)\b",
    "kaldiraçlar": r"\bkaldiraç\w*\s+(?:her zaman|daima)\s+kuvvetten\s+kazan(?:ir|dirir)\b",
    "kalp kasi": r"\bkalp kasi\s+(?:da\s+)?(?:iskelet kasiyla ayni şekilde\s+)?istemli(?:dir)?\b",
}


def evaluate_answer(
    review: Evaluation, answer: str, misconceptions: list[str]
) -> Evaluation:
    """Yanıt doğrudan bir yanılgıysa 'konu dışı' gibi geri bildirimi düzelt."""
    assertion = normalize(answer)
    if "?" in assertion or re.search(
        r"\b(?:yanliş|değil|hatali|doğru değil|itemez|itmez|sanirdim|saniyordum|yanilgi)\w*",
        assertion,
    ):
        return review
    for entry in misconceptions:
        claim, marker, correction = entry.partition("(Yanlış:")
        key = normalize(claim)
        pattern = next(
            (
                pattern
                for prefix, pattern in _CLAIMS.items()
                if key.startswith(prefix + " ")
            ),
            None,
        )
        if marker and pattern and re.search(pattern, assertion):
            fact = correction.removesuffix(")").strip().replace(";", ".")
            if not fact:
                continue
            # Yanılgı metni modelin kendi sözleriyle düzeltilebilmişse notunu koru.
            if not review.correct and normalize(fact).rstrip(".") in normalize(
                review.note
            ):
                return review
            return Evaluation(
                correct=False,
                note=". ".join(
                    sentence[0].upper() + sentence[1:]
                    for sentence in fact.split(". ")
                    if sentence
                ),
            )
    return review
