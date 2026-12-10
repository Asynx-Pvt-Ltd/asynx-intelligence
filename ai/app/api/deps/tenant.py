"""Tenant authentication and internal service-to-service authorization dependencies."""

import hmac
from dataclasses import dataclass
from typing import Optional

from fastapi import Depends, Header, HTTPException, status

from app.core.config import settings


@dataclass(frozen=True)
class TenantContext:
    """Authenticated tenant context propagated from the Next.js BFF."""

    user_id: str
    org_id: str
    org_role: str = "org:member"

    @property
    def is_admin(self) -> bool:
        """Return True when the authenticated user holds the org:admin role."""
        return self.org_role == "org:admin"


def verify_internal_api_key(
    x_internal_api_key: Optional[str] = Header(default=None, alias="X-Internal-API-Key"),
) -> None:
    """Verify the shared internal BFF-to-backend secret using constant-time comparison.

    - If ``INTERNAL_API_KEY`` is configured, ``X-Internal-API-Key`` must match it.
    - If ``INTERNAL_API_KEY`` is unset and ``REQUIRE_INTERNAL_AUTH`` is True, fail closed with 503.
    - If both are unset, allow local development traffic through.
    """
    expected_key = settings.INTERNAL_API_KEY
    if expected_key:
        if not x_internal_api_key or not hmac.compare_digest(x_internal_api_key, expected_key):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or missing internal API key",
            )
        return

    if settings.REQUIRE_INTERNAL_AUTH:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Internal authentication is required but INTERNAL_API_KEY is not configured",
        )


def get_tenant_context(
    _: None = Depends(verify_internal_api_key),
    x_tenant_org_id: Optional[str] = Header(default=None, alias="X-Tenant-Org-Id"),
    x_tenant_user_id: Optional[str] = Header(default=None, alias="X-Tenant-User-Id"),
    x_tenant_role: Optional[str] = Header(default=None, alias="X-Tenant-Role"),
) -> TenantContext:
    """Extract and validate tenant identity headers into a TenantContext."""
    org_id = (x_tenant_org_id or "").strip()
    user_id = (x_tenant_user_id or "").strip()

    if not org_id or not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing required tenant headers (X-Tenant-Org-Id, X-Tenant-User-Id)",
        )

    org_role = (x_tenant_role or "").strip() or "org:member"
    return TenantContext(user_id=user_id, org_id=org_id, org_role=org_role)


def require_org_admin(
    tenant: TenantContext = Depends(get_tenant_context),
) -> TenantContext:
    """Require that the authenticated tenant user has the ``org:admin`` role."""
    if not tenant.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization admin role required",
        )
    return tenant
