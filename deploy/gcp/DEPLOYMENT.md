# Keystone by Asynx — 100% GCP Cloud Run Deployment Guide ($0 Idle Cost)

Standardized two-environment setup:
- **Local Development**: `ai/.env.development.local` + `frontend/.env.development.local` *(automatically overrides `.env` when running `pnpm dev` locally)*
- **Production (GCP Cloud Run)**: `ai/.env` + `frontend/.env` *(used verbatim by `deploy/gcp/deploy-*.sh` without editing deploy scripts)*

---

## Step 1 — Provision Free PostgreSQL + PGVector (Neon or Supabase)

1. Create a free Neon project (scales to zero) and enable `pgvector` once in SQL Editor:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
2. Copy the **Direct connection string** (`postgresql://user:pass@ep-xxxx...neon.tech/neondb?sslmode=require`).

---

## Step 2 — Prepare Environments (`Local` vs `Production`)

1. Move your local Mac mini settings (`ENVIRONMENT=development`, local Postgres URI, `http://localhost:8090/llm/v1`, dev Clerk keys, `AI_BACKEND_URL=http://localhost:8000/api/v1`) into:
   - `ai/.env.development.local`
   - `frontend/.env.development.local`
2. Put your **production** values into `ai/.env` and `frontend/.env` (using [ai/.env.example](file:///Users/shadowctrl/Documents/code/Asynx/asynx-intelligence/ai/.env.example) and [frontend/.env.example](file:///Users/shadowctrl/Documents/code/Asynx/asynx-intelligence/frontend/.env.example)), including:
   - In `ai/.env`: `ENVIRONMENT=production`, `REQUIRE_INTERNAL_AUTH=true`, `WEB_CONCURRENCY=1`, Neon `POSTGRES_URI`, `INTERNAL_API_KEY`, `CONFIG_ENCRYPTION_KEY`, `FRONTEND_HOST`, and sandbox keys.
   - In `frontend/.env`: `NODE_ENV=production`, Clerk keys, `NEXT_PUBLIC_APP_URL`, and the same `INTERNAL_API_KEY`.

Both `.env` and `.env.development.local` are ignored by Git (`.gitignore`), Docker (`.dockerignore`), and Cloud Build (`.gcloudignore`).

---

## Step 3 — Deploy Both Services to Cloud Run (`$0` Idle)

```bash
cd /Users/shadowctrl/Documents/code/Asynx/asynx-intelligence

# 1. Sync lockfiles once before building Docker images
pnpm install
(cd ai && uv lock)

# 2. Deploy keystone-ai + keystone-web in one command
#    Default (--cloud): builds remotely in Google Cloud Build
#    Local   (--local): builds locally for linux/amd64 with Docker Buildx & pushes directly (avoids Cloud Build minutes)
chmod +x deploy/gcp/deploy-ai-cloudrun.sh deploy/gcp/deploy-frontend-cloudrun.sh deploy/gcp/deploy-all.sh
./deploy/gcp/deploy-all.sh          # or ./deploy/gcp/deploy-all.sh --local
```

`deploy-all.sh` deploys `keystone-ai` using `ai/.env`, passes the live AI URL into `keystone-web` alongside `frontend/.env`, and declaratively syncs all environment variables and `BACKEND_CORS_ORIGINS` on `keystone-ai` via `--env-vars-file` (which always updates changed keys and deletes any stale keys removed from `.env`).

---

## Step 4 — Verify & Map Custom Domain

1. Smoke checks:
   - `curl https://<keystone-web-url>/api/health` → `{"status":"ok"}`
   - `curl https://<keystone-ai-url>/api/v1/health` → `{"status":"ok"}`
   - `curl -i https://<keystone-ai-url>/api/v1/org/ai-config` → `401`
2. Map your custom domain (`keystone.asynx.in`) to **`keystone-web`** in Cloud Run → Custom Domains, update Clerk to Production keys (`pk_live_` / `sk_live_`) in `frontend/.env`, update `FRONTEND_HOST` in `ai/.env`, and run `./deploy/gcp/deploy-all.sh` again.
