#!/usr/bin/env bash
set -euo pipefail

# One-command full GCP Cloud Run deployment for Keystone by Asynx:
#   1. Deploys `keystone-ai` (single FastAPI Docker image, min-instances=0)
#   2. Captures AI Cloud Run URL -> injects AI_BACKEND_URL into `keystone-web`
#   3. Deploys `keystone-web` (Next.js standalone container, min-instances=0)
#   4. Updates CORS (`FRONTEND_HOST` / `BACKEND_CORS_ORIGINS`) on `keystone-ai`

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

PROJECT_ID="${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${GCP_REGION:-us-central1}"
AI_SERVICE="${CLOUD_RUN_AI_SERVICE:-keystone-ai}"
WEB_SERVICE="${CLOUD_RUN_WEB_SERVICE:-keystone-web}"
AI_ENV_FILE="${AI_ENV_FILE:-${REPO_ROOT}/ai/.env.cloudrun}"
FRONTEND_ENV_FILE="${FRONTEND_ENV_FILE:-${REPO_ROOT}/frontend/.env.cloudrun}"

if [[ -z "${PROJECT_ID}" ]]; then
	echo "Error: Set GCP_PROJECT_ID or run 'gcloud config set project <PROJECT_ID>'." >&2
	exit 1
fi

if [[ ! -f "${AI_ENV_FILE}" ]]; then
	echo "Error: Missing ${AI_ENV_FILE}. Copy ai/.env.cloudrun.example to ai/.env.cloudrun first." >&2
	exit 1
fi

if [[ ! -f "${FRONTEND_ENV_FILE}" ]]; then
	echo "Error: Missing ${FRONTEND_ENV_FILE}. Copy frontend/.env.cloudrun.example to frontend/.env.cloudrun first." >&2
	exit 1
fi

echo "==> [1/3] Deploying ${AI_SERVICE}..."
GCP_PROJECT_ID="${PROJECT_ID}" GCP_REGION="${REGION}" CLOUD_RUN_AI_SERVICE="${AI_SERVICE}" AI_ENV_FILE="${AI_ENV_FILE}" \
	bash "${SCRIPT_DIR}/deploy-ai-cloudrun.sh"

AI_URL="$(gcloud run services describe "${AI_SERVICE}" --project "${PROJECT_ID}" --region "${REGION}" --format 'value(status.url)')"
export AI_BACKEND_URL="${AI_URL}/api/v1"

echo "==> [2/3] Deploying ${WEB_SERVICE} with AI_BACKEND_URL=${AI_BACKEND_URL}..."
GCP_PROJECT_ID="${PROJECT_ID}" GCP_REGION="${REGION}" CLOUD_RUN_WEB_SERVICE="${WEB_SERVICE}" FRONTEND_ENV_FILE="${FRONTEND_ENV_FILE}" \
	bash "${SCRIPT_DIR}/deploy-frontend-cloudrun.sh"

WEB_URL="$(gcloud run services describe "${WEB_SERVICE}" --project "${PROJECT_ID}" --region "${REGION}" --format 'value(status.url)')"

echo "==> [3/3] Syncing CORS origins on ${AI_SERVICE}..."
gcloud run services update "${AI_SERVICE}" \
	--project "${PROJECT_ID}" \
	--region "${REGION}" \
	--update-env-vars "BACKEND_CORS_ORIGINS=${WEB_URL}"

echo ""
echo "================================================================="
echo "Keystone by Asynx deployed (scale-to-zero / $0 idle cost):"
echo "  Web App (Client URL): ${WEB_URL}"
echo "  AI API (Internal BFF): ${AI_URL}/api/v1"
echo "================================================================="
