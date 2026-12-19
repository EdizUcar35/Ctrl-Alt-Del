"""OpenAI uyumlu sağlayıcı. Hata gövdeleri, anahtarlar ve istemler loglanmaz."""

import asyncio
import logging
import os

import httpx

logger = logging.getLogger(__name__)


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
                    choice = response.json()["choices"][0]
                    if choice.get("finish_reason") in ("length", "max_tokens"):
                        logger.warning(
                            "provider_output_truncated max_tokens=%d retry=%d",
                            payload["max_tokens"],
                            retry,
                        )
                        if payload["max_tokens"] == 2048 and retry < 3:
                            payload["max_tokens"] = 4096
                            continue
                        raise ModelError
                    result = choice["message"]
                    if isinstance(result, dict):
                        return result
                except (ValueError, KeyError, IndexError, TypeError, AttributeError):
                    pass
                logger.warning(
                    "invalid_provider_response status=%d", response.status_code
                )
                raise ModelError
            logger.warning(
                "provider_http_error status=%d attempt=%d",
                response.status_code,
                retry + 1,
            )
            if response.status_code not in (408, 429, 500, 502, 503, 504):
                raise ModelError
        except httpx.TransportError as exc:
            logger.warning(
                "provider_transport_error type=%s attempt=%d",
                type(exc).__name__,
                retry + 1,
            )
        if retry < 3:
            await asyncio.sleep(2**retry)
    raise ModelError
