"""
Utilities for message handling, prompt building, and message preparation.
Centralizes logic for extracting user messages, building system prompts, and preparing messages for LLM.
"""

from typing import Any, Dict, List

from app.constants.prompt_templates import (
    DOCUMENT_CONTEXT_SYSTEM_PROMPT,
    STRICT_GROUNDING_SYSTEM_PROMPT,
    STRUCTURED_OUTPUT_SYSTEM_PROMPT,
)
from app.schemas.chat import Message


def extract_last_user_message(messages: List[Message]) -> str:
    """Extract the last user message content from a list of messages."""
    return next(
        (m.content for m in reversed(messages) if m.role == "user"), ""
    )


def build_system_prompts(
    include_structured: bool = True,
    include_rag_context: bool = False,
    strict_grounding: bool = False,
) -> List[Dict[str, str]]:
    """Build system prompts to prepend to LLM messages."""
    prompts: List[Dict[str, str]] = []

    if include_structured:
        prompts.append({
            "role": "system",
            "content": STRUCTURED_OUTPUT_SYSTEM_PROMPT.strip(),
        })

    if include_rag_context:
        prompts.append({
            "role": "system",
            "content": DOCUMENT_CONTEXT_SYSTEM_PROMPT.strip(),
        })

    if strict_grounding:
        prompts.append({
            "role": "system",
            "content": STRICT_GROUNDING_SYSTEM_PROMPT.strip(),
        })

    return prompts


def prepare_messages_for_llm(
    messages: List[Message],
    include_structured_output: bool = True,
    include_rag_context: bool = False,
    strict_grounding: bool = False,
) -> List[Dict[str, Any]]:
    """Convert Message objects to dicts and prepend configured system prompts."""
    system_prompts = build_system_prompts(
        include_structured=include_structured_output,
        include_rag_context=include_rag_context,
        strict_grounding=strict_grounding,
    )
    messages_dicts = [m.model_dump() for m in messages]
    return system_prompts + messages_dicts
