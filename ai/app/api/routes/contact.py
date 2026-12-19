"""Route for public Keystone contact / enterprise demo submissions."""

import logging

from fastapi import APIRouter, Depends, Request, status

from app.api.deps import verify_internal_api_key
from app.core.contact_service import (
    get_localized_ack_message,
    process_contact_submission,
)
from app.core.exceptions import QuotaExceededError
from app.core.rate_limit import SlidingWindowRateLimiter
from app.schemas.contact import (
    ContactSubmissionRequest,
    ContactSubmissionResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/contact", tags=["Contact"])

_CONTACT_MAX_REQUESTS = 5
_CONTACT_WINDOW_SECONDS = 600  # 10 minutes
contact_ip_limiter = SlidingWindowRateLimiter()


def _extract_client_ip(request: Request) -> str:
    """Resolve client IP from forwarding headers or peer socket address."""
    forwarded_for = request.headers.get("x-forwarded-for", "")
    if forwarded_for:
        first_ip = forwarded_for.split(",", 1)[0].strip()
        if first_ip:
            return first_ip

    real_ip = request.headers.get("x-real-ip", "").strip()
    if real_ip:
        return real_ip

    if request.client and request.client.host:
        return request.client.host
    return "unknown"


@router.post(
    "",
    response_model=ContactSubmissionResponse,
    status_code=status.HTTP_200_OK,
)
async def submit_contact_request(
    payload: ContactSubmissionRequest,
    request: Request,
    _: None = Depends(verify_internal_api_key),
) -> ContactSubmissionResponse:
    """Validate and process a Keystone contact/demo request (SMTP + Twenty CRM)."""
    client_ip = _extract_client_ip(request)
    allowed, retry_after = contact_ip_limiter.check_and_record(
        key=f"contact:{client_ip}",
        max_requests=_CONTACT_MAX_REQUESTS,
        window_seconds=_CONTACT_WINDOW_SECONDS,
    )
    if not allowed:
        raise QuotaExceededError(
            code="CONTACT_RATE_LIMIT",
            message="Too many contact requests from this IP. Please try again later.",
            limit=_CONTACT_MAX_REQUESTS,
            retry_after=retry_after,
        ).to_http_exception()

    ack_message = get_localized_ack_message(payload.locale)

    if payload.website_honeypot:
        logger.info("Contact honeypot triggered; skipping email and CRM dispatch")
        return ContactSubmissionResponse(
            ok=True,
            email_sent=False,
            user_copy_sent=False,
            crm_synced=False,
            message=ack_message,
        )

    email_sent, user_copy_sent, crm_synced = await process_contact_submission(payload)
    return ContactSubmissionResponse(
        ok=True,
        email_sent=email_sent,
        user_copy_sent=user_copy_sent,
        crm_synced=crm_synced,
        message=ack_message,
    )
