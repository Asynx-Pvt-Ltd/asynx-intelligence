"""Pydantic request and response schemas for the public Keystone contact/demo endpoint."""

import re
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

SupportedLocale = Literal["en", "ar", "de", "fr", "es"]
DeploymentInterest = Literal["sandbox", "byok", "private", "unsure"]

_EMAIL_REGEX = re.compile(
    r"^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@"
    r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
    r"(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$"
)


def _clean_single_line(value: object, *, allow_empty: bool) -> Optional[str]:
    """Strip whitespace and collapse newlines on single-line text fields."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Field must be a string")
    cleaned = re.sub(r"[\r\n]+", " ", value).strip()
    if not cleaned:
        return None if allow_empty else ""
    return cleaned


class ContactSubmissionRequest(BaseModel):
    """Validated payload submitted by the Keystone contact / enterprise demo form."""

    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., max_length=254)
    company: Optional[str] = Field(default=None, max_length=150)
    role: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=40)
    team_size: Optional[str] = Field(default=None, max_length=40)
    deployment_interest: DeploymentInterest = "byok"
    message: str = Field(..., min_length=5, max_length=4000)
    locale: SupportedLocale = "en"
    source_url: Optional[str] = Field(default=None, max_length=500)
    website_honeypot: Optional[str] = Field(default=None, max_length=500)

    @field_validator("name", mode="before")
    @classmethod
    def _validate_name(cls, v: object) -> str:
        cleaned = _clean_single_line(v, allow_empty=False)
        if cleaned is None:
            raise ValueError("Name is required")
        return cleaned

    @field_validator("email", mode="before")
    @classmethod
    def _validate_email(cls, v: object) -> str:
        if not isinstance(v, str):
            raise ValueError("Email must be a string")
        if "\r" in v or "\n" in v:
            raise ValueError("Email must not contain newline characters")
        normalized = v.strip().lower()
        if not normalized or len(normalized) > 254 or not _EMAIL_REGEX.match(normalized):
            raise ValueError("Invalid email address format")
        local_part, _, _ = normalized.partition("@")
        if len(local_part) > 64:
            raise ValueError("Invalid email address format")
        return normalized

    @field_validator(
        "company",
        "role",
        "phone",
        "team_size",
        "source_url",
        "website_honeypot",
        mode="before",
    )
    @classmethod
    def _validate_optional_single_line(cls, v: object) -> Optional[str]:
        return _clean_single_line(v, allow_empty=True)

    @field_validator("message", mode="before")
    @classmethod
    def _validate_message(cls, v: object) -> str:
        if not isinstance(v, str):
            raise ValueError("Message must be a string")
        return v.replace("\r\n", "\n").replace("\r", "\n").strip()

    @field_validator("locale", mode="before")
    @classmethod
    def _validate_locale(cls, v: object) -> object:
        if isinstance(v, str):
            return v.strip().lower()
        return v


class ContactSubmissionResponse(BaseModel):
    """Response returned after processing a contact or enterprise demo request."""

    ok: bool
    email_sent: bool
    user_copy_sent: bool
    crm_synced: bool
    message: str
