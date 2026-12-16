"""Routes for per-organization BYOK and private AI endpoint configuration."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import TenantContext, get_tenant_context, require_org_admin
from app.core.db import get_db
from app.core.org_ai_config import (
    build_org_config_response,
    delete_org_ai_config,
    discover_org_endpoint_models,
    test_org_ai_connection,
    upsert_org_ai_config,
    verify_org_ai_update_before_save,
)
from app.schemas.org_config import (
    OrgAIConfigResponse,
    OrgAIConfigTestRequest,
    OrgAIConfigTestResponse,
    OrgAIConfigUpdate,
    OrgEndpointModelsRequest,
    OrgEndpointModelsResponse,
)

router = APIRouter(prefix="/org/ai-config", tags=["Organization AI Config"])


@router.get("", response_model=OrgAIConfigResponse)
def get_org_config(
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
) -> OrgAIConfigResponse:
    """Return the authenticated organization's AI mode, usage, and masked config."""
    return build_org_config_response(
        db=db,
        org_id=tenant.org_id,
        include_masks=tenant.is_admin,
        is_admin=tenant.is_admin,
    )


@router.put("", response_model=OrgAIConfigResponse)
async def update_org_config(
    payload: OrgAIConfigUpdate,
    tenant: TenantContext = Depends(require_org_admin),
    db: Session = Depends(get_db),
) -> OrgAIConfigResponse:
    """Verify and store the organization's encrypted BYOK/private AI configuration."""
    await verify_org_ai_update_before_save(db=db, org_id=tenant.org_id, payload=payload)
    upsert_org_ai_config(
        db=db,
        org_id=tenant.org_id,
        user_id=tenant.user_id,
        payload=payload,
    )
    return build_org_config_response(
        db=db,
        org_id=tenant.org_id,
        include_masks=True,
        is_admin=True,
    )


@router.delete("", response_model=OrgAIConfigResponse)
def reset_org_config(
    tenant: TenantContext = Depends(require_org_admin),
    db: Session = Depends(get_db),
) -> OrgAIConfigResponse:
    """Delete the organization's custom AI configuration and revert to Sandbox mode."""
    delete_org_ai_config(db=db, org_id=tenant.org_id)
    return build_org_config_response(
        db=db,
        org_id=tenant.org_id,
        include_masks=True,
        is_admin=True,
    )


@router.post("/test", response_model=OrgAIConfigTestResponse)
async def test_org_config(
    payload: OrgAIConfigTestRequest,
    tenant: TenantContext = Depends(require_org_admin),
    db: Session = Depends(get_db),
) -> OrgAIConfigTestResponse:
    """Test live connectivity for an organization's AI provider without exposing secrets."""
    return await test_org_ai_connection(
        db=db,
        org_id=tenant.org_id,
        payload=payload,
    )


@router.post("/models", response_model=OrgEndpointModelsResponse)
async def list_endpoint_models(
    payload: OrgEndpointModelsRequest,
    tenant: TenantContext = Depends(require_org_admin),
    db: Session = Depends(get_db),
) -> OrgEndpointModelsResponse:
    """Auto-query available models from a custom/private OpenAI-compatible endpoint."""
    return await discover_org_endpoint_models(
        db=db,
        org_id=tenant.org_id,
        payload=payload,
    )
