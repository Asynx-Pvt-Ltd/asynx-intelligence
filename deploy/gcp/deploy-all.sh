#!/usr/bin/env bash
set -euo pipefail

# One-command full GCP Cloud Run deployment for Keystone by Asynx.
# Usage: ./deploy-all.sh [--local | --cloud]  (or BUILD_MODE=local)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

source "${SCRIPT_DIR}/common.sh"
MODE="$(resolve_build_mode "$@")"

PROJECT_ID="${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${GCP_REGION:-asia-southeast1}"
AI_SERVICE="${CLOUD_RUN_AI_SERVICE:-keystone-ai}"
WEB_SERVICE="${CLOUD_RUN_WEB_SERVICE:-keystone-web}"
AI_ENV_FILE="${AI_ENV_FILE:-${REPO_ROOT}/ai/.env}"
FRONTEND_ENV_FILE="${FRONTEND_ENV_FILE:-${REPO_ROOT}/frontend/.env}"

[[ -n "${PROJECT_ID}" ]] || { echo "Error: Set GCP_PROJECT_ID or run 'gcloud config set project <ID>'." >&2; exit 1; }
[[ -f "${AI_ENV_FILE}" ]] || { echo "Error: Missing ${AI_ENV_FILE}. Create production ai/.env first." >&2; exit 1; }
[[ -f "${FRONTEND_ENV_FILE}" ]] || { echo "Error: Missing ${FRONTEND_ENV_FILE}. Create production frontend/.env first." >&2; exit 1; }

echo "==> [1/3] Deploying ${AI_SERVICE} (build mode: ${MODE})..."
BUILD_MODE="${MODE}" GCP_PROJECT_ID="${PROJECT_ID}" GCP_REGION="${REGION}" CLOUD_RUN_AI_SERVICE="${AI_SERVICE}" AI_ENV_FILE="${AI_ENV_FILE}" \
	bash "${SCRIPT_DIR}/deploy-ai-cloudrun.sh"

AI_URL="$(gcloud run services describe "${AI_SERVICE}" --project "${PROJECT_ID}" --region "${REGION}" --format 'value(status.url)')"
export AI_BACKEND_URL="${AI_URL}/api/v1"

echo "==> [2/3] Deploying ${WEB_SERVICE} (build mode: ${MODE}) with AI_BACKEND_URL=${AI_BACKEND_URL}..."
BUILD_MODE="${MODE}" GCP_PROJECT_ID="${PROJECT_ID}" GCP_REGION="${REGION}" CLOUD_RUN_WEB_SERVICE="${WEB_SERVICE}" FRONTEND_ENV_FILE="${FRONTEND_ENV_FILE}" \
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
