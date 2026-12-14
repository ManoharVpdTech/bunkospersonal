import json
import os
from typing import Any

_redis_client = None


def _get_client():
    global _redis_client
    redis_url = os.getenv("REDIS_URL")
    if not redis_url:
        return None
    if _redis_client is None:
        import redis
        _redis_client = redis.from_url(
            redis_url,
            decode_responses=True,
            socket_connect_timeout=2,
            socket_timeout=2,
        )
    return _redis_client


def cache_get(key: str) -> Any | None:
    """Return cached JSON-decoded value or None on miss/error."""
    try:
        client = _get_client()
        if not client:
            return None
        raw = client.get(key)
        return json.loads(raw) if raw is not None else None
    except Exception:
        return None


def cache_set(key: str, value: Any, ttl_seconds: int = 60) -> None:
    """Cache JSON-serializable value with TTL; ignore errors."""
    try:
        client = _get_client()
        if not client:
            return
        client.setex(key, ttl_seconds, json.dumps(value, default=str))
    except Exception:
        pass


def cache_delete_prefix(prefix: str) -> None:
    """Delete all keys matching prefix*; ignore errors."""
    try:
        client = _get_client()
        if not client:
            return
        keys = list(client.scan_iter(match=f"{prefix}*"))
        if keys:
            client.delete(*keys)
    except Exception:
        pass
