#!/usr/bin/env bash
set -euo pipefail

# Deploy `keystone-web` (Next.js standalone) to GCP Cloud Run.
# Usage: ./deploy-frontend-cloudrun.sh [--local | --cloud]  (or BUILD_MODE=local)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
ENV_FILE="${FRONTEND_ENV_FILE:-${REPO_ROOT}/frontend/.env}"

source "${SCRIPT_DIR}/common.sh"
MODE="$(resolve_build_mode "$@")"

PROJECT_ID="${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${GCP_REGION:-asia-southeast1}"
SERVICE_NAME="${CLOUD_RUN_WEB_SERVICE:-keystone-web}"
REPO_NAME="${ARTIFACT_REPO:-cloud-run-source-deploy}"
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}:latest"

[[ -n "${PROJECT_ID}" ]] || { echo "Error: Set GCP_PROJECT_ID or run 'gcloud config set project <ID>'." >&2; exit 1; }
[[ -f "${ENV_FILE}" ]] || { echo "Error: Missing ${ENV_FILE}. Create production frontend/.env first." >&2; exit 1; }

CLOUDRUN_ENV_JSON="$(mktemp "${TMPDIR:-/tmp}/keystone-web-env.XXXXXX.json")"
trap 'rm -f "${CLOUDRUN_ENV_JSON}"' EXIT
AI_BACKEND_URL_OVERRIDE="${AI_BACKEND_URL:-}" python3 "${SCRIPT_DIR}/env-to-json.py" "${ENV_FILE}" "${CLOUDRUN_ENV_JSON}"

CLERK_PK="$(python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); print(d.get("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",""))' "${CLOUDRUN_ENV_JSON}")"
APP_URL="$(python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); print(d.get("NEXT_PUBLIC_APP_URL",""))' "${CLOUDRUN_ENV_JSON}")"

if [[ "${MODE}" == "local" ]]; then
	build_and_push_local "${PROJECT_ID}" "${REGION}" "${REPO_NAME}" "${IMAGE_URI}" \
		"${REPO_ROOT}/frontend/Dockerfile" "${REPO_ROOT}" \
		--build-arg "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${CLERK_PK}" \
		--build-arg "NEXT_PUBLIC_APP_URL=${APP_URL}"
else
	ensure_artifact_repo "${PROJECT_ID}" "${REGION}" "${REPO_NAME}"
	gcloud builds submit "${REPO_ROOT}" --project "${PROJECT_ID}" --region "${REGION}" \
		--config "${SCRIPT_DIR}/cloudbuild.frontend.yaml" \
		--substitutions "_IMAGE_URI=${IMAGE_URI},_NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${CLERK_PK},_NEXT_PUBLIC_APP_URL=${APP_URL}"
fi

gcloud run deploy "${SERVICE_NAME}" \
	--project "${PROJECT_ID}" --region "${REGION}" \
	--image "${IMAGE_URI}" --platform managed --allow-unauthenticated \
	--min-instances 0 --max-instances 3 --cpu 1 --memory 512Mi \
	--concurrency 80 --timeout 300 --cpu-throttling --port 3000 \
	--env-vars-file "${CLOUDRUN_ENV_JSON}"

gcloud run services describe "${SERVICE_NAME}" --project "${PROJECT_ID}" --region "${REGION}" --format 'value(status.url)'
