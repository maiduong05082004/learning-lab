"""Lightweight in-memory IP rate limiter for sensitive endpoints."""

from __future__ import annotations

import math
import threading
import time
from collections import deque
from collections.abc import Callable

from fastapi import HTTPException, Request, status


class InMemoryRateLimiter:
    """Thread-safe sliding-window rate limiter keyed by scope + client IP."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def check(self, key: str, limit: int, window_seconds: int) -> int | None:
        """Record a hit for key; return Retry-After seconds if limit exceeded, else None."""
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits.get(key)
            if bucket is None:
                bucket = deque()
                self._hits[key] = bucket

            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= limit:
                retry_after = max(1, math.ceil(bucket[0] + window_seconds - now))
                return retry_after

            bucket.append(now)

            if len(self._hits) > 1000:
                self._prune_empty(cutoff)

        return None

    def _prune_empty(self, cutoff: float) -> None:
        stale_keys = [
            k for k, q in self._hits.items() if not q or q[-1] <= cutoff
        ]
        for k in stale_keys:
            self._hits.pop(k, None)

    def reset(self) -> None:
        """Clear all recorded hits (useful in tests)."""
        with self._lock:
            self._hits.clear()


_default_limiter = InMemoryRateLimiter()


def rate_limit(scope: str, limit: int, window_seconds: int = 60) -> Callable[[Request], None]:
    """Create a FastAPI dependency enforcing an IP-based rate limit."""

    def _dependency(request: Request) -> None:
        limiter: InMemoryRateLimiter = getattr(request.app.state, "rate_limiter", _default_limiter)
        client_ip = request.client.host if request.client and request.client.host else "unknown"
        retry_after = limiter.check(f"{scope}:{client_ip}", limit=limit, window_seconds=window_seconds)
        if retry_after is not None:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Quá nhiều yêu cầu, vui lòng thử lại sau.",
                headers={"Retry-After": str(retry_after)},
            )

    return _dependency
