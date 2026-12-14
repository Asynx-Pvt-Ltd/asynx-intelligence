#!/usr/bin/env bash
set -euo pipefail

# Deploy the Next.js frontend container (`keystone-web`) to GCP Cloud Run (scale-to-zero).
# Reads values from `frontend/.env.cloudrun` if present; exported shell env vars take precedence.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
FRONTEND_DIR="${REPO_ROOT}/frontend"
ENV_FILE="${FRONTEND_ENV_FILE:-${FRONTEND_DIR}/.env.cloudrun}"

read_yaml_value() {
	local file="$1"
	local key="$2"
	if [[ ! -f "${file}" ]]; then
		return 0
	fi
	awk -v k="${key}" '
		$0 ~ "^" k ":[[:space:]]*" {
			sub("^" k ":[[:space:]]*", "", $0)
			gsub(/^[[:space:]]+|[[:space:]]+$/, "", $0)
			gsub(/^"|"$|^\047|\047$/, "", $0)
			print $0
			exit
		}
	' "${file}"
}

PROJECT_ID="${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${GCP_REGION:-us-central1}"
SERVICE_NAME="${CLOUD_RUN_WEB_SERVICE:-keystone-web}"
REPO_NAME="${ARTIFACT_REPO:-keystone}"
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}:latest"

if [[ -z "${PROJECT_ID}" ]]; then
	echo "Error: Set GCP_PROJECT_ID or run 'gcloud config set project <PROJECT_ID>'." >&2
	exit 1
fi

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:-$(read_yaml_value "${ENV_FILE}" "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY")}"
CLERK_SECRET_KEY="${CLERK_SECRET_KEY:-$(read_yaml_value "${ENV_FILE}" "CLERK_SECRET_KEY")}"
AI_BACKEND_URL="${AI_BACKEND_URL:-$(read_yaml_value "${ENV_FILE}" "AI_BACKEND_URL")}"
INTERNAL_API_KEY="${INTERNAL_API_KEY:-$(read_yaml_value "${ENV_FILE}" "INTERNAL_API_KEY")}"
NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-$(read_yaml_value "${ENV_FILE}" "NEXT_PUBLIC_APP_URL")}"
NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-https://keystone.asynx.in}"

: "${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:?Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY in shell or frontend/.env.cloudrun}"
: "${CLERK_SECRET_KEY:?Set CLERK_SECRET_KEY in shell or frontend/.env.cloudrun}"
: "${AI_BACKEND_URL:?Set AI_BACKEND_URL in shell or frontend/.env.cloudrun}"
: "${INTERNAL_API_KEY:?Set INTERNAL_API_KEY in shell or frontend/.env.cloudrun}"

gcloud artifacts repositories describe "${REPO_NAME}" \
	--project "${PROJECT_ID}" \
	--location "${REGION}" >/dev/null 2>&1 || \
gcloud artifacts repositories create "${REPO_NAME}" \
	--project "${PROJECT_ID}" \
	--repository-format docker \
	--location "${REGION}"

echo "Building ${IMAGE_URI} via Cloud Build..."
gcloud builds submit "${REPO_ROOT}" \
	--project "${PROJECT_ID}" \
	--region "${REGION}" \
	--config "${SCRIPT_DIR}/cloudbuild.frontend.yaml" \
	--substitutions "_IMAGE_URI=${IMAGE_URI},_NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY},_NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}"

WEB_ENV_FILE="$(mktemp "${TMPDIR:-/tmp}/keystone-web-env.XXXXXX.yaml")"
trap 'rm -f "${WEB_ENV_FILE}"' EXIT

cat > "${WEB_ENV_FILE}" <<EOF
NODE_ENV: "production"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}"
NEXT_PUBLIC_APP_URL: "${NEXT_PUBLIC_APP_URL}"
CLERK_SECRET_KEY: "${CLERK_SECRET_KEY}"
AI_BACKEND_URL: "${AI_BACKEND_URL}"
INTERNAL_API_KEY: "${INTERNAL_API_KEY}"
EOF

echo "Deploying ${SERVICE_NAME} to Cloud Run (${REGION})..."
gcloud run deploy "${SERVICE_NAME}" \
	--project "${PROJECT_ID}" \
	--region "${REGION}" \
	--image "${IMAGE_URI}" \
	--platform managed \
	--allow-unauthenticated \
	--min-instances 0 \
	--max-instances 3 \
	--cpu 1 \
	--memory 512Mi \
	--concurrency 80 \
	--timeout 300 \
	--cpu-throttling \
	--port 3000 \
	--env-vars-file "${WEB_ENV_FILE}"

SERVICE_URL="$(gcloud run services describe "${SERVICE_NAME}" --project "${PROJECT_ID}" --region "${REGION}" --format 'value(status.url)')"
echo ""
echo "Deployed ${SERVICE_NAME}: ${SERVICE_URL}"
