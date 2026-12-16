#!/usr/bin/env bash
# Shared DRY helpers for Cloud Run build & deployment scripts.

resolve_build_mode() {
	local mode="${BUILD_MODE:-cloud}"
	for arg in "$@"; do
		case "${arg}" in
			--local) mode="local" ;;
			--cloud) mode="cloud" ;;
			*) echo "Error: Unknown flag '${arg}'. Supported flags: --local | --cloud" >&2; exit 1 ;;
		esac
	done
	echo "${mode}"
}

ensure_artifact_repo() {
	local project="$1"
	local region="$2"
	local repo="$3"
	gcloud artifacts repositories describe "${repo}" --project "${project}" --location "${region}" >/dev/null 2>&1 || \
		gcloud artifacts repositories create "${repo}" --project "${project}" --repository-format docker --location "${region}"
}

build_and_push_local() {
	local project="$1"
	local region="$2"
	local repo="$3"
	local image_uri="$4"
	local dockerfile="$5"
	local context="$6"
	shift 6

	command -v docker >/dev/null 2>&1 || { echo "Error: Docker is required for --local builds." >&2; exit 1; }
	ensure_artifact_repo "${project}" "${region}" "${repo}"
	gcloud auth configure-docker "${region}-docker.pkg.dev" --quiet

	local platform="${BUILD_PLATFORM:-linux/amd64}"
	echo "Building ${image_uri} locally for ${platform}..." >&2
	docker buildx build --platform "${platform}" -f "${dockerfile}" "$@" -t "${image_uri}" --push "${context}"
}

deploy_cloudrun_image() {
	local service="$1"
	local project="$2"
	local region="$3"
	local image_uri="$4"
	local port="$5"
	local memory="$6"
	local concurrency="$7"
	local env_json="$8"

	gcloud run deploy "${service}" \
		--project "${project}" --region "${region}" \
		--image "${image_uri}" --platform managed --allow-unauthenticated \
		--min-instances 0 --max-instances 3 --cpu 1 --memory "${memory}" \
		--concurrency "${concurrency}" --timeout 300 --cpu-throttling --port "${port}" \
		--env-vars-file "${env_json}"
}
