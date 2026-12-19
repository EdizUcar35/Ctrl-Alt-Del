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


def _same_example(lesson, previous):
    # Sadece alan adı değiştirilmiş ya da sözcükleri yeniden sıralanmış örnekleri yakala.
    def tokens(item):
        stripped = _words(item.text).replace(_words(item.analogy_domain), " ")
        return {word for word in stripped.split() if len(word) > 2}

    left, right = tokens(lesson), tokens(previous)
    return len(left & right) >= 4 and len(left & right) / len(left | right) >= 0.7


def validate_lesson(lesson: Lesson, previous: Lesson | None, *, grade=None):
    if grade and grade >= 13 and len(lesson.text.split()) > 60:
        raise LessonIssue(
            "text alanını 60 kelimeye indir. Tek cümlelik tanımla başla, kısa bir örnek ver."
        )
    if _words(lesson.limit) in {_words(lesson.text), _words(lesson.question)} or _words(
        lesson.limit
    ) in {"yok", "sinir yok", "siniri yok", "fark yok", "ayni şey"}:
        raise LessonIssue(
            "limit alanında analojinin açıklayamadığı somut biyolojik farkı belirt."
        )
    if "?" in lesson.text or _repeats(lesson.question, lesson.text):
        raise LessonIssue(
            "text alanında soru sormadan benzetmeyi ve nedenini açıkla. "
            "question için anlatımdan farklı bir olay seç ve sınıf düzeyine uygun bir soru sor."
        )
    if re.search(r"\b(?:mi|mu|mü)(?:dir|dur|dür)?$", _words(lesson.question)):
        raise LessonIssue("Evet/hayır yerine farklı bir olayda sonucu ve nedenini sor.")
    if previous and _repeats(lesson.question, previous.question):
        raise LessonIssue(
            "Önceki soruyu tekrarlama. Aynı kavramı yeni bir durumda sınayan soru yaz."
        )
    if previous and (
        _repeats(lesson.text, previous.text) or _same_example(lesson, previous)
    ):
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


def validate_feedback(review: Evaluation, *, answer="", question=""):
    """Notu kalite açısından denetle. Doğruluk kararını yalnızca model verir."""
    if review.correct and answer:
        reply = _words(answer)
        claim, separator, reason = reply.partition(" çünkü ")
        # Salt tekrar için yeniden değerlendirme iste. Puanı yerelde değiştirme.
        if reply == _words(question) or (
            separator and reason and set(reason.split()) <= set(claim.split())
        ):
            raise LessonIssue(
                "Soru tekrarı veya döngüsel ifade bir gerekçe sunmuyor. "
                "Ana fikri yeniden değerlendir ve eksikse tek ipucu ver."
            )
    if not review.correct and _words(review.note) in {
        "konu dişi",
        "konu dişi cevap",
        "yanliş",
        "yanliş cevap",
        "ilgisiz",
        "tekrar dene",
    }:
        raise LessonIssue(
            "note alanında öğrencinin açıklamasını ölçütle karşılaştır. Yanlış fikri "
            "müfredattan tek bir ipucuyla ele al. Yalnızca bir etiket verme."
        )
