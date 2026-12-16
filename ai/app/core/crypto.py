"""Symmetric encryption helpers for per-organization AI credentials.

Uses ``cryptography.fernet`` when available, with a standard-library
HMAC-SHA256-CTR Encrypt-then-MAC (``v1:...``) fallback when ``cryptography``
is not yet installed in the runtime environment.
"""

import base64
import binascii
import hashlib
import hmac
import logging
import os
from typing import Optional, Tuple

from app.core.config import settings

logger = logging.getLogger(__name__)

try:
    from cryptography.fernet import Fernet, InvalidToken

    _HAS_FERNET = True
except ImportError:  # pragma: no cover - fallback active before cryptography install
    Fernet = None  # type: ignore[assignment]
    InvalidToken = Exception  # type: ignore[assignment,misc]
    _HAS_FERNET = False

_V1_PREFIX = "v1:"
_V1_NONCE_LEN = 16
_V1_TAG_LEN = 32
_WARNED_LOCAL_DEV_KEY = False


def _resolve_master_key() -> bytes:
    """Return a 32-byte master encryption key from settings."""
    global _WARNED_LOCAL_DEV_KEY

    raw_key = settings.CONFIG_ENCRYPTION_KEY
    if not raw_key:
        if settings.ENVIRONMENT != "local":
            raise RuntimeError(
                "CONFIG_ENCRYPTION_KEY must be configured in non-local environments."
            )
        if not _WARNED_LOCAL_DEV_KEY:
            logger.warning(
                "CONFIG_ENCRYPTION_KEY is not set; using a deterministic local-dev fallback key."
            )
            _WARNED_LOCAL_DEV_KEY = True
        seed = "keystone-local-dev-master-key"
        return hashlib.sha256(seed.encode("utf-8")).digest()

    stripped = raw_key.strip()
    try:
        decoded = base64.urlsafe_b64decode(stripped.encode("ascii"))
        if len(decoded) == 32 and base64.urlsafe_b64encode(decoded).decode("ascii") == stripped:
            return decoded
    except (binascii.Error, UnicodeEncodeError, ValueError):
        pass

    return hashlib.sha256(stripped.encode("utf-8")).digest()


def _derive_v1_subkeys(master_key: bytes) -> Tuple[bytes, bytes]:
    """Derive independent encryption and authentication keys for v1 fallback."""
    enc_key = hmac.new(master_key, b"asynx-v1-enc", hashlib.sha256).digest()
    mac_key = hmac.new(master_key, b"asynx-v1-mac", hashlib.sha256).digest()
    return enc_key, mac_key


def _v1_keystream(enc_key: bytes, nonce: bytes, length: int) -> bytes:
    """Generate a CTR-style HMAC-SHA256 keystream of ``length`` bytes."""
    stream = bytearray()
    counter = 0
    while len(stream) < length:
        block = hmac.new(
            enc_key,
            nonce + counter.to_bytes(4, "big"),
            hashlib.sha256,
        ).digest()
        stream.extend(block)
        counter += 1
    return bytes(stream[:length])


def _encrypt_v1(plaintext: str, master_key: bytes) -> str:
    """Encrypt plaintext using stdlib HMAC-SHA256-CTR Encrypt-then-MAC."""
    enc_key, mac_key = _derive_v1_subkeys(master_key)
    pt_bytes = plaintext.encode("utf-8")
    nonce = os.urandom(_V1_NONCE_LEN)
    keystream = _v1_keystream(enc_key, nonce, len(pt_bytes))
    ciphertext = bytes(a ^ b for a, b in zip(pt_bytes, keystream))
    tag = hmac.new(mac_key, b"v1:" + nonce + ciphertext, hashlib.sha256).digest()
    token = base64.urlsafe_b64encode(nonce + ciphertext + tag).decode("ascii")
    return f"{_V1_PREFIX}{token}"


def _decrypt_v1(token: str, master_key: bytes) -> str:
    """Decrypt a ``v1:...`` Encrypt-then-MAC token."""
    payload = token[len(_V1_PREFIX) :]
    try:
        raw = base64.urlsafe_b64decode(payload.encode("ascii"))
    except (binascii.Error, UnicodeEncodeError, ValueError) as exc:
        raise ValueError("Invalid encrypted secret encoding") from exc

    if len(raw) < _V1_NONCE_LEN + _V1_TAG_LEN:
        raise ValueError("Invalid encrypted secret payload")

    nonce = raw[:_V1_NONCE_LEN]
    tag = raw[-_V1_TAG_LEN:]
    ciphertext = raw[_V1_NONCE_LEN:-_V1_TAG_LEN]

    enc_key, mac_key = _derive_v1_subkeys(master_key)
    expected_tag = hmac.new(
        mac_key, b"v1:" + nonce + ciphertext, hashlib.sha256
    ).digest()
    if not hmac.compare_digest(tag, expected_tag):
        raise ValueError("Invalid encrypted secret authentication tag")

    keystream = _v1_keystream(enc_key, nonce, len(ciphertext))
    pt_bytes = bytes(a ^ b for a, b in zip(ciphertext, keystream))
    return pt_bytes.decode("utf-8")


def encrypt_secret(plaintext: str) -> str:
    """Encrypt a plaintext secret for persistent database storage."""
    master_key = _resolve_master_key()
    if _HAS_FERNET and Fernet is not None:
        fernet_key = base64.urlsafe_b64encode(master_key)
        return Fernet(fernet_key).encrypt(plaintext.encode("utf-8")).decode("ascii")
    return _encrypt_v1(plaintext, master_key)


def decrypt_secret(ciphertext: str) -> str:
    """Decrypt a stored secret encrypted by either Fernet or ``v1:`` fallback."""
    master_key = _resolve_master_key()
    if ciphertext.startswith(_V1_PREFIX):
        return _decrypt_v1(ciphertext, master_key)

    if not _HAS_FERNET or Fernet is None:
        raise RuntimeError(
            "The 'cryptography' package is required to decrypt Fernet-encrypted secrets."
        )

    fernet_key = base64.urlsafe_b64encode(master_key)
    try:
        return Fernet(fernet_key).decrypt(ciphertext.encode("ascii")).decode("utf-8")
    except InvalidToken as exc:
        raise ValueError("Failed to decrypt secret: invalid token or key") from exc


def mask_secret(secret: Optional[str]) -> Optional[str]:
    """Return an irreversible first-and-last character preview (e.g. ``s••••••••9``)."""
    if not secret:
        return None
    trimmed = secret.strip()
    if not trimmed:
        return None
    if len(trimmed) < 6:
        return "••••••••"
    return f"{trimmed[0]}••••••••{trimmed[-1]}"
