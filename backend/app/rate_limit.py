"""Thread-safe sliding-window rate limiter for Native Cadence API protection."""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque

from fastapi import Depends, HTTPException, Request, status

from .auth import get_current_user
from .config import settings


def get_client_ip(request: Request) -> str:
    """Extract client IP safely, respecting Railway/proxy X-Forwarded-For."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class SlidingWindowRateLimiter:
    """In-memory sliding-window rate limiter safe across FastAPI threadpool workers."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def clear(self) -> None:
        with self._lock:
            self._buckets.clear()

    def check(self, bucket: str, identifier: str, limit: int, window_seconds: int = 60) -> None:
        if not settings.RATE_LIMIT_ENABLED or limit <= 0:
            return
        now = time.monotonic()
        cutoff = now - window_seconds
        key = f"{bucket}:{identifier}"
        with self._lock:
            if len(self._buckets) > 4096:
                stale_keys = [k for k, dq in self._buckets.items() if not dq or dq[-1] <= cutoff]
                for k in stale_keys:
                    del self._buckets[k]
            dq = self._buckets[key]
            while dq and dq[0] <= cutoff:
                dq.popleft()
            if len(dq) >= limit:
                retry_after = max(1, int(window_seconds - (now - dq[0])) + 1)
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Too many requests. Please wait {retry_after}s and try again.",
                    headers={"Retry-After": str(retry_after)},
                )
            dq.append(now)


rate_limiter = SlidingWindowRateLimiter()


def rate_limit_ai(user: dict = Depends(get_current_user)) -> dict:
    rate_limiter.check("ai", str(user["id"]), settings.RATE_LIMIT_AI_PER_MIN, 60)
    return user


def rate_limit_tts(user: dict = Depends(get_current_user)) -> dict:
    rate_limiter.check("tts", str(user["id"]), settings.RATE_LIMIT_TTS_PER_MIN, 60)
    return user


def rate_limit_auth(request: Request) -> None:
    rate_limiter.check("auth", get_client_ip(request), settings.RATE_LIMIT_AUTH_PER_MIN, 60)


def rate_limit_contact(request: Request) -> None:
    rate_limiter.check("contact", get_client_ip(request), settings.RATE_LIMIT_CONTACT_PER_MIN, 60)
