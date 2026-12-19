"""OpenAI uyumlu sağlayıcı. Hata gövdeleri, anahtarlar ve istemler loglanmaz."""

import asyncio
import os

import httpx


class ModelError(Exception):
    pass


class NotConfigured(ModelError):
    pass


def settings():
    base = os.getenv("LLM_BASE_URL", "").strip().rstrip("/")
    key = os.getenv("LLM_API_KEY", "").strip()
    model = os.getenv("LLM_MODEL", "").strip()
    if (
        not all((base, key, model))
        or key.startswith("buraya_")
        or model.startswith("buraya_")
    ):
        raise NotConfigured
    try:
        url = httpx.URL(base)
    except httpx.InvalidURL as exc:
        raise NotConfigured from exc
    if not url.host or url.userinfo or url.query or url.fragment:
        raise NotConfigured
    if url.scheme != "https" and not (
        url.scheme == "http" and url.host in {"127.0.0.1", "localhost"}
    ):
        raise NotConfigured
    return base, key, model


async def complete(client, messages, tools):
    base, key, model = settings()
    payload = {
        "model": model,
        "max_tokens": 2048,
        "messages": messages,
        "tools": tools,
        "tool_choice": "required",
    }
    for retry in range(4):
        try:
            response = await client.post(
                base + "/chat/completions",
                json=payload,
                timeout=60,
                headers={"Authorization": "Bearer " + key},
            )
            if response.is_success:
                try:
                    result = response.json()["choices"][0]["message"]
                    if isinstance(result, dict):
                        return result
                except (ValueError, KeyError, IndexError, TypeError):
                    pass
                raise ModelError
            if response.status_code not in (408, 429, 500, 502, 503, 504):
                raise ModelError
        except httpx.TransportError:
            pass
        if retry < 3:
            await asyncio.sleep(2**retry)
    raise ModelError
