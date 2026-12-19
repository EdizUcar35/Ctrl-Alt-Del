"""Tek Uvicorn süreci için küçük, sınırlı istek sayacı ve JSON gövde sınırı."""

from collections import defaultdict, deque
from time import monotonic

from starlette.responses import JSONResponse

MAX_BODY = 16 * 1024


class RequestLimits:
    def __init__(self, app):
        self.app = app
        self.calls = defaultdict(deque)

    async def __call__(self, scope, receive, send):
        if (
            scope["type"] != "http"
            or scope["method"] not in ("POST", "PATCH")
            or scope["path"] == "/api/health"
        ):
            return await self.app(scope, receive, send)

        async def reject(status):
            await JSONResponse({"detail": "İstek kabul edilmedi."}, status)(
                scope, receive, send
            )

        headers = dict(scope["headers"])
        if (
            headers.get(b"content-type", b"").split(b";")[0].strip().lower()
            != b"application/json"
        ):
            return await reject(415)
        if headers.get(b"sec-fetch-site") == b"cross-site":
            return await reject(403)
        # Proxy üzerinden gelen keyfi X-Forwarded-For değerlerine güvenme.
        host = (scope.get("client") or ("unknown",))[0]
        now = monotonic()
        if len(self.calls) >= 1024:
            self.calls = defaultdict(
                deque, {k: v for k, v in self.calls.items() if v and v[-1] > now - 60}
            )
            if host not in self.calls and len(self.calls) >= 1024:
                return await reject(429)
        window = self.calls[host]
        while window and window[0] <= now - 60:
            window.popleft()
        if len(window) >= 60:
            return await reject(429)
        window.append(now)

        body = bytearray()
        while True:
            event = await receive()
            if event["type"] == "http.disconnect":
                return
            if len(body) + len(event.get("body", b"")) > MAX_BODY:
                return await reject(413)
            body.extend(event.get("body", b""))
            if not event.get("more_body"):
                break

        sent = False

        async def replay():
            nonlocal sent
            if not sent:
                sent = True
                return {"type": "http.request", "body": bytes(body)}
            return await receive()

        await self.app(scope, replay, send)
