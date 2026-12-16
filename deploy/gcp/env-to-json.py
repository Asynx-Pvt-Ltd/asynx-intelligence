#!/usr/bin/env python3
"""Convert a dotenv file into Cloud Run `--env-vars-file` JSON cleanly without hardcoded keys."""

import json
import os
import sys
from pathlib import Path


def parse_dotenv(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export "):].strip()
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
            value = value[1:-1]
        # Cloud Run reserves PORT automatically; all other keys flow verbatim from .env
        if key and key != "PORT":
            env[key] = value
    return env


def main() -> None:
    if len(sys.argv) < 3:
        raise SystemExit("Usage: env-to-json.py <input-.env> <output-.json>")

    src = Path(sys.argv[1])
    dst = Path(sys.argv[2])
    env_map = parse_dotenv(src)

    # Allow deploy-all.sh to inject live AI_BACKEND_URL when deploying services together
    override_ai_url = os.environ.get("AI_BACKEND_URL_OVERRIDE", "").strip()
    if override_ai_url:
        env_map["AI_BACKEND_URL"] = override_ai_url

    # Allow deploy-all.sh to append live WEB_URL into BACKEND_CORS_ORIGINS declaratively
    append_cors = os.environ.get("CORS_ORIGIN_APPEND", "").strip().rstrip("/")
    if append_cors:
        existing_raw = env_map.get("BACKEND_CORS_ORIGINS", "")
        origins = [o.strip().rstrip("/") for o in existing_raw.split(",") if o.strip()]
        frontend_host = env_map.get("FRONTEND_HOST", "").strip().rstrip("/")
        if append_cors not in origins and append_cors != frontend_host:
            origins.append(append_cors)
        env_map["BACKEND_CORS_ORIGINS"] = ",".join(origins)

    dst.write_text(json.dumps(env_map, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
