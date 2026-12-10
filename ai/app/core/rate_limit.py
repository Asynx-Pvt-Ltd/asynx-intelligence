"""Sandbox rate limiting, atomic PostgreSQL daily quota tracking, and LLM parameter sanitization."""

import math
import threading
import time
import uuid
from collections import deque
from datetime import datetime, timedelta, timezone
from typing import Any, Deque, Dict, Literal, Optional, Tuple

from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import QuotaExceededError
from app.models.org_config import TenantDailyUsage

_ALLOWED_LLM_OPTIONS = frozenset(
    {"temperature", "max_tokens", "top_p", "reasoning_effort"}
)
_ALLOWED_REASONING_EFFORTS = frozenset({"none", "minimal", "low", "medium", "high"})
_BYOK_MAX_K = 50


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._buckets: Dict[str, Deque[float]] = {}

    def check_and_record(
        self,
        key: str,
        max_requests: int,
        window_seconds: int = 60,
    ) -> Tuple[bool, int]:
        """Record a request if under ``max_requests`` in the trailing ``window_seconds``.

        Returns:
            Tuple of ``(allowed, retry_after_seconds)``.
        """
        if max_requests <= 0:
            return False, max(1, window_seconds)

        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            bucket = self._buckets.get(key)
            if bucket is None:
                bucket = deque()
                self._buckets[key] = bucket

            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= max_requests:
                retry_after = max(1, int(math.ceil(bucket[0] + window_seconds - now)))
                return False, retry_after

            bucket.append(now)

            # Periodically prune empty buckets to bound memory growth
            if len(self._buckets) > 1024:
                stale_keys = [
                    k for k, q in self._buckets.items() if not q or q[-1] <= cutoff
                ]
                for stale_key in stale_keys:
                    del self._buckets[stale_key]

            return True, 0


sandbox_rpm_limiter = SlidingWindowRateLimiter()


def _seconds_until_utc_midnight() -> int:
    """Return the number of seconds remaining until the next UTC day boundary."""
    now = datetime.now(timezone.utc)
    next_midnight = datetime.combine(
        now.date() + timedelta(days=1),
        datetime.min.time(),
        tzinfo=timezone.utc,
    )
    return max(1, int(math.ceil((next_midnight - now).total_seconds())))


def _quota_meta(kind: Literal["chat", "pdf"]) -> Tuple[str, int, str]:
    """Return ``(error_code, daily_limit, human_label)`` for the given quota kind."""
    if kind == "chat":
        return (
            "SANDBOX_DAILY_CHAT_LIMIT",
            settings.DEMO_DAILY_CHAT_LIMIT,
            "daily chat messages",
        )
    return (
        "SANDBOX_DAILY_PDF_LIMIT",
        settings.DEMO_DAILY_PDF_LIMIT,
        "daily PDF uploads",
    )


def consume_sandbox_quota(
    db: Session,
    org_id: str,
    kind: Literal["chat", "pdf"],
) -> Dict[str, int]:
    """Enforce Sandbox RPM and atomic daily PostgreSQL quota for an organization.

    Raises:
        HTTPException (429): When either RPM or daily quota is exceeded.
    """
    allowed, rpm_retry_after = sandbox_rpm_limiter.check_and_record(
        key=f"sandbox:{org_id}",
        max_requests=settings.DEMO_RPM_LIMIT,
        window_seconds=60,
    )
    if not allowed:
        raise QuotaExceededError(
            code="SANDBOX_RPM_LIMIT",
            message=(
                f"Sandbox rate limit reached ({settings.DEMO_RPM_LIMIT} requests/min). "
                "Add your own API keys in Organization Settings for unlimited access."
            ),
            limit=settings.DEMO_RPM_LIMIT,
            retry_after=rpm_retry_after,
        ).to_http_exception()

    code, daily_limit, label = _quota_meta(kind)
    daily_retry_after = _seconds_until_utc_midnight()

    if daily_limit <= 0:
        raise QuotaExceededError(
            code=code,
            message=(
                f"Sandbox limit of {daily_limit} {label} reached. "
                "Configure your own API keys in Organization Settings to continue."
            ),
            limit=daily_limit,
            retry_after=daily_retry_after,
        ).to_http_exception()

    today_utc = datetime.now(timezone.utc).date()
    now_utc = datetime.now(timezone.utc)
    dialect_name = db.bind.dialect.name if db.bind is not None else ""

    if dialect_name == "postgresql":
        target_col = (
            TenantDailyUsage.chat_count
            if kind == "chat"
            else TenantDailyUsage.pdf_count
        )
        set_clause: Dict[str, Any] = (
            {
                "chat_count": TenantDailyUsage.chat_count + 1,
                "updated_at": now_utc,
            }
            if kind == "chat"
            else {
                "pdf_count": TenantDailyUsage.pdf_count + 1,
                "updated_at": now_utc,
            }
        )
        stmt = (
            pg_insert(TenantDailyUsage)
            .values(
                id=uuid.uuid4(),
                org_id=org_id,
                usage_date=today_utc,
                chat_count=1 if kind == "chat" else 0,
                pdf_count=1 if kind == "pdf" else 0,
                updated_at=now_utc,
            )
            .on_conflict_do_update(
                index_elements=["org_id", "usage_date"],
                set_=set_clause,
                where=(target_col < daily_limit),
            )
            .returning(TenantDailyUsage.chat_count, TenantDailyUsage.pdf_count)
        )
        row = db.execute(stmt).first()
        if row is None:
            db.rollback()
            raise QuotaExceededError(
                code=code,
                message=(
                    f"Daily Sandbox quota of {daily_limit} {label} exceeded. "
                    "Configure your own API keys in Organization Settings for unlimited usage."
                ),
                limit=daily_limit,
                retry_after=daily_retry_after,
            ).to_http_exception()

        db.commit()
        return {"chat_count": int(row.chat_count), "pdf_count": int(row.pdf_count)}

    # Non-PostgreSQL fallback (e.g. SQLite unit tests)
    usage = (
        db.query(TenantDailyUsage)
        .filter(
            TenantDailyUsage.org_id == org_id,
            TenantDailyUsage.usage_date == today_utc,
        )
        .first()
    )
    if usage is None:
        usage = TenantDailyUsage(
            org_id=org_id,
            usage_date=today_utc,
            chat_count=1 if kind == "chat" else 0,
            pdf_count=1 if kind == "pdf" else 0,
            updated_at=now_utc,
        )
        db.add(usage)
        db.commit()
        return {"chat_count": usage.chat_count, "pdf_count": usage.pdf_count}

    current = usage.chat_count if kind == "chat" else usage.pdf_count
    if current >= daily_limit:
        raise QuotaExceededError(
            code=code,
            message=(
                f"Daily Sandbox quota of {daily_limit} {label} exceeded. "
                "Configure your own API keys in Organization Settings for unlimited usage."
            ),
            limit=daily_limit,
            retry_after=daily_retry_after,
        ).to_http_exception()

    if kind == "chat":
        usage.chat_count += 1
    else:
        usage.pdf_count += 1
    usage.updated_at = now_utc
    db.commit()
    return {"chat_count": usage.chat_count, "pdf_count": usage.pdf_count}


def get_sandbox_usage(db: Session, org_id: str) -> Dict[str, int]:
    """Return current UTC daily Sandbox usage and configured limits for an organization."""
    today_utc = datetime.now(timezone.utc).date()
    usage = (
        db.query(TenantDailyUsage)
        .filter(
            TenantDailyUsage.org_id == org_id,
            TenantDailyUsage.usage_date == today_utc,
        )
        .first()
    )
    return {
        "chat_used": int(usage.chat_count) if usage else 0,
        "chat_limit": settings.DEMO_DAILY_CHAT_LIMIT,
        "pdf_used": int(usage.pdf_count) if usage else 0,
        "pdf_limit": settings.DEMO_DAILY_PDF_LIMIT,
        "rpm_limit": settings.DEMO_RPM_LIMIT,
    }


def sanitize_k(k: int, is_sandbox: bool) -> int:
    """Clamp RAG top-k retrieval count according to Sandbox vs. BYOK limits."""
    max_k = settings.DEMO_MAX_K if is_sandbox else _BYOK_MAX_K
    return max(0, min(int(k), max_k))


def sanitize_llm_options(
    kwargs: Optional[Dict[str, Any]],
    is_sandbox: bool,
) -> Dict[str, Any]:
    """Filter and clamp user-supplied LLM kwargs against a strict allowlist."""
    if not kwargs:
        return {}

    sanitized: Dict[str, Any] = {}
    for key, value in kwargs.items():
        if key not in _ALLOWED_LLM_OPTIONS or value is None:
            continue

        if key == "temperature":
            try:
                temp = float(value)
            except (TypeError, ValueError):
                continue
            sanitized["temperature"] = max(0.0, min(temp, 2.0))

        elif key == "top_p":
            try:
                top_p = float(value)
            except (TypeError, ValueError):
                continue
            sanitized["top_p"] = max(0.0, min(top_p, 1.0))

        elif key == "max_tokens":
            if isinstance(value, bool):
                continue
            try:
                max_tokens = int(value)
            except (TypeError, ValueError):
                continue
            if max_tokens < 1:
                continue
            if is_sandbox:
                max_tokens = min(max_tokens, settings.DEMO_MAX_TOKENS)
            sanitized["max_tokens"] = max_tokens

        elif key == "reasoning_effort":
            if isinstance(value, str):
                effort = value.strip().lower()
                if effort in _ALLOWED_REASONING_EFFORTS:
                    sanitized["reasoning_effort"] = effort

    return sanitized
