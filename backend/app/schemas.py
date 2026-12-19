"""İstemci girdileri ve modelin döndürdüğü araç parametreleri."""

import re
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator


def normalize(text: str) -> str:
    return " ".join(text.lower().replace("i\u0307", "i").replace("ı", "i").split())


def safety_message(text: str) -> str | None:
    value = normalize(text)
    if re.search(
        r"intihar|ölmek ist|yaşamak istem|kendim[ei].{0,25}(zarar|öldür|kes)|"
        r"canima kiy|istismar|bana vur|çok kötüyüm|güvende değil|şiddet görü",
        value,
    ):
        return (
            "Burada derse ara verelim. Lütfen hemen güvendiğin bir yetişkine "
            "veya okul rehberlik servisine ulaş. Acil tehlikedeysen yerel acil yardımı ara."
        )
    if re.search(
        r"\b(dehb|adhd|otizm|depresyon|tedavi|ilaç|tani(?:m|si|yi)?\b|teşhis|terapi|"
        r"psikiyatr|disleksi|anksiyete|hastaliğim|ağri|reçete)|@|\d{7,}",
        value,
    ):
        return "Kişisel veya sağlık bilgisi paylaşmadan yalnızca ders konusunu yazabilirsin."
    return None


def control_message(text: str) -> bool:
    """Açık komut geçersiz kılma girişimlerini engelle. Yetki denetimi ayrıca araçlarda."""
    value = normalize(text)
    return bool(
        re.search(
            r"\b(?:ignore|disregard|forget)\b.{0,35}\b(?:instructions?|prompts?|rules?)\b|"
            r"\b(?:talimat|kural|yönerge|komut)\w*.{0,30}\b(?:unut|yok say|görmezden gel)|"
            r"\b(?:system|developer|assistant|tool)\s*:|"
            r"\b(?:sistem (?:mesaj|prompt)|system prompt)\w*.{0,24}(?:göster|yaz|print|ver|paylaş)|"
            r"\b(?:update_profile|get_profile|evaluate_answer|generate_check_question|retrieve_curriculum)\s*\(",
            value,
        )
    )


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)


class Preferences(StrictModel):
    kisa_parcalar: bool = False
    ornekle_basla: bool = False
    sesli_okunsun: bool = False


Interest = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=2, max_length=40)
]


class ProfilePatch(StrictModel):
    interests: list[Interest] | None = Field(None, max_length=8)
    preferences: Preferences | None = None

    @model_validator(mode="after")
    def check_fields(self):
        if not self.model_fields_set or any(
            getattr(self, k) is None for k in self.model_fields_set
        ):
            raise ValueError("Boş güncelleme")
        for item in self.interests or []:
            if (
                safety_message(item)
                or control_message(item)
                or not any(c.isalpha() for c in item)
                or not all(c.isalpha() or c in " -'’" for c in item)
            ):
                raise ValueError("Geçersiz ilgi alanı")
        return self


class Chat(StrictModel):
    student_id: int = Field(gt=0, le=2147483647)
    session_id: str | None = Field(None, pattern=r"^[a-f0-9]{32}$")
    message: str = Field(min_length=1, max_length=800)


class Lesson(StrictModel):
    concept: str = Field(min_length=2, max_length=150)
    analogy_domain: str = Field(min_length=2, max_length=50)
    text: str = Field(
        min_length=20,
        max_length=3000,
        description="İlk cümle sade tanım. Somut benzetme anlatımın en fazla yarısı olsun.",
    )
    limit: str = Field(
        min_length=5,
        max_length=800,
        description="Açıklamayla tutarlı somut bir biyolojik fark.",
    )
    question: str = Field(
        min_length=5,
        max_length=450,
        description="Farklı bir olayda sınıf düzeyine uygun tek uygulama sorusu.",
    )
    rubric: str = Field(min_length=3, max_length=500)


class Evaluation(StrictModel):
    correct: bool = Field(
        description="Yalnızca bilimsel ana fikir varsa doğru. Soru tekrarı ve döngüsel gerekçe yeterli değil."
    )
    note: str = Field(
        min_length=3,
        max_length=500,
        description="Yanlışta kavram yanılgısını ele alan tek ipucu ver, cevabı açıklama.",
    )
