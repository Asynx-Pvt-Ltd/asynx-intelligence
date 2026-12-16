#!/usr/bin/env bash
set -euo pipefail

# Deploy the Keystone AI backend (single FastAPI Docker image) to GCP Cloud Run.
# Usage: ./deploy-ai-cloudrun.sh [--local | --cloud]  (or BUILD_MODE=local)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
AI_DIR="${REPO_ROOT}/ai"
ENV_FILE="${AI_ENV_FILE:-${AI_DIR}/.env}"

source "${SCRIPT_DIR}/common.sh"
MODE="$(resolve_build_mode "$@")"

PROJECT_ID="${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${GCP_REGION:-asia-southeast1}"
SERVICE_NAME="${CLOUD_RUN_AI_SERVICE:-keystone-ai}"
REPO_NAME="${ARTIFACT_REPO:-cloud-run-source-deploy}"
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}:latest"

[[ -n "${PROJECT_ID}" ]] || { echo "Error: Set GCP_PROJECT_ID or run 'gcloud config set project <ID>'." >&2; exit 1; }
[[ -f "${ENV_FILE}" ]] || { echo "Error: Missing ${ENV_FILE}. Create production ai/.env first." >&2; exit 1; }

if command -v uv >/dev/null 2>&1; then
	(cd "${AI_DIR}" && (uv lock --check || uv lock))
fi

CLOUDRUN_ENV_JSON="$(mktemp "${TMPDIR:-/tmp}/keystone-ai-env.XXXXXX.json")"
trap 'rm -f "${CLOUDRUN_ENV_JSON}"' EXIT
python3 "${SCRIPT_DIR}/env-to-json.py" "${ENV_FILE}" "${CLOUDRUN_ENV_JSON}"

if [[ "${MODE}" == "local" ]]; then
	build_and_push_local "${PROJECT_ID}" "${REGION}" "${REPO_NAME}" "${IMAGE_URI}" "${AI_DIR}/Dockerfile" "${AI_DIR}"
	deploy_cloudrun_image "${SERVICE_NAME}" "${PROJECT_ID}" "${REGION}" "${IMAGE_URI}" "8000" "1Gi" "40" "${CLOUDRUN_ENV_JSON}"
else
	gcloud run deploy "${SERVICE_NAME}" \
		--project "${PROJECT_ID}" --region "${REGION}" \
		--source "${AI_DIR}" --platform managed --allow-unauthenticated \
		--min-instances 0 --max-instances 3 --cpu 1 --memory 1Gi \
		--concurrency 40 --timeout 300 --cpu-throttling --port 8000 \
		--env-vars-file "${CLOUDRUN_ENV_JSON}"
fi

gcloud run services describe "${SERVICE_NAME}" --project "${PROJECT_ID}" --region "${REGION}" --format 'value(status.url)'
