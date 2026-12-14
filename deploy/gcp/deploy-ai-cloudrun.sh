#!/usr/bin/env bash
set -euo pipefail

# Deploy the Keystone AI backend (single FastAPI Docker image) to GCP Cloud Run
# configured for scale-to-zero ($0 idle running cost).

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
AI_DIR="${REPO_ROOT}/ai"

PROJECT_ID="${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${GCP_REGION:-us-central1}"
SERVICE_NAME="${CLOUD_RUN_AI_SERVICE:-keystone-ai}"
ENV_FILE="${AI_ENV_FILE:-${AI_DIR}/.env.cloudrun}"

if [[ -z "${PROJECT_ID}" ]]; then
	echo "Error: Set GCP_PROJECT_ID or run 'gcloud config set project <PROJECT_ID>'." >&2
	exit 1
fi

if [[ ! -f "${ENV_FILE}" ]]; then
	echo "Error: Missing ${ENV_FILE}. Copy ai/.env.cloudrun.example to ai/.env.cloudrun (YAML string values)." >&2
	exit 1
fi

if command -v uv >/dev/null 2>&1; then
	echo "Verifying ai/uv.lock consistency before Docker build..."
	(cd "${AI_DIR}" && (uv lock --check || uv lock))
fi

MERGED_ENV_FILE="$(mktemp "${TMPDIR:-/tmp}/keystone-ai-env.XXXXXX.yaml")"
trap 'rm -f "${MERGED_ENV_FILE}"' EXIT

# Force production safety flags in a temporary YAML file (cannot combine --set-env-vars with --env-vars-file)
grep -Ev '^(ENVIRONMENT|REQUIRE_INTERNAL_AUTH|WEB_CONCURRENCY):' "${ENV_FILE}" > "${MERGED_ENV_FILE}"
cat >> "${MERGED_ENV_FILE}" <<'EOF'
ENVIRONMENT: "production"
REQUIRE_INTERNAL_AUTH: "true"
WEB_CONCURRENCY: "1"
EOF

# Note: Cloud Run allows unauthenticated edge invocation ONLY so Next.js (on Vercel or Cloud Run)
# can reach FastAPI over HTTPS; FastAPI immediately rejects any request missing X-Internal-API-Key
# because REQUIRE_INTERNAL_AUTH=true.
echo "Deploying ${SERVICE_NAME} to Cloud Run (${REGION}) in project ${PROJECT_ID}..."
gcloud run deploy "${SERVICE_NAME}" \
	--project "${PROJECT_ID}" \
	--region "${REGION}" \
	--source "${AI_DIR}" \
	--platform managed \
	--allow-unauthenticated \
	--min-instances 0 \
	--max-instances 3 \
	--cpu 1 \
	--memory 1Gi \
	--concurrency 40 \
	--timeout 300 \
	--cpu-throttling \
	--port 8000 \
	--env-vars-file "${MERGED_ENV_FILE}"

SERVICE_URL="$(gcloud run services describe "${SERVICE_NAME}" --project "${PROJECT_ID}" --region "${REGION}" --format 'value(status.url)')"
echo ""
echo "Deployed ${SERVICE_NAME}: ${SERVICE_URL}"
echo "Health check: ${SERVICE_URL}/api/v1/health"
echo "Set AI_BACKEND_URL=${SERVICE_URL}/api/v1 on your Next.js deployment (Vercel or Cloud Run)."
