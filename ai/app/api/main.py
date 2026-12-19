from fastapi import APIRouter

from app.api.routes import chat, contact, health, org_config, rag

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(chat.router)
api_router.include_router(rag.router)
api_router.include_router(org_config.router)
api_router.include_router(contact.router)