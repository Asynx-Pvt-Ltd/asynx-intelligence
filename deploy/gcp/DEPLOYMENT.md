# Keystone by Asynx — 100% GCP Cloud Run Deployment Guide ($0 Idle Cost)

Full-GCP scale-to-zero architecture ready to share with enterprise clients:

- **Web App + Next.js BFF (`keystone-web`)**: **GCP Cloud Run** (`frontend/Dockerfile`, `--min-instances=0`, `--memory=512Mi`, `--timeout=300`, up to 25 MB PDF uploads)
- **AI & RAG Service (`keystone-ai`)**: **GCP Cloud Run** (`ai/Dockerfile`, `--min-instances=0`, `--memory=1Gi`, `--timeout=300`, `--workers=1`)
- **PostgreSQL + PGVector**: **Neon Free Tier** *(scales to zero, built-in `pgvector`)* or **Supabase Free Tier**
- **Authentication & Multi-Tenancy**: **Clerk** (Organizations enabled, personal accounts hidden)

Both Cloud Run services scale automatically down to `0` instances when nobody is evaluating the demo, keeping monthly idle infrastructure cost at **$0** (Cloud Run's free tier includes 2M requests, 180k vCPU-seconds, and 360k GiB-seconds per month).

---

## Step 1 — Provision Free PostgreSQL + PGVector (Neon or Supabase)

### Option A: Neon (Recommended)
1. Create a free project in Neon and enable `pgvector` once in SQL Editor:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
2. Copy the **Direct connection string** (or session endpoint without `-pooler`):
   ```text
   postgresql://user:password@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require
   ```
   *(Keystone normalizes `postgresql://` and `postgres://` automatically to `postgresql+psycopg://`.)*

### Option B: Supabase
1. Create a free Supabase project and enable **`vector`** under **Database → Extensions**.
2. Under **Connect → Session pooler** (`port 5432`), copy the URI.

---

## Step 2 — Configure Clerk

1. In Clerk Dashboard → **Organizations** → **Enable Organizations**.
2. Leave **Allow users to create organizations** enabled so new evaluation clients can create their workspace inside `OrganizationGate`.
3. For a public client domain (`keystone.asynx.in`), switch Clerk to Production keys (`pk_live_` / `sk_live_`) after mapping your domain.

---

## Step 3 — Enable GCP APIs & Prepare Env Files

1. Authenticate & enable Cloud Run + Cloud Build + Artifact Registry once:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_GCP_PROJECT_ID
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
   ```

2. Generate shared secrets:
   ```bash
   openssl rand -hex 32
   python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   ```

3. Sync lockfiles once on your Mac mini before building:
   ```bash
   cd /Users/shadowctrl/Documents/code/Asynx/asynx-intelligence
   pnpm install
   (cd ai && uv lock)
   ```

4. Create the two Cloud Run YAML config files (both ignored by `.gitignore` and `.gcloudignore`):
   ```bash
   cp ai/.env.cloudrun.example ai/.env.cloudrun
   cp frontend/.env.cloudrun.example frontend/.env.cloudrun
   ```
   - Fill `ai/.env.cloudrun` with `POSTGRES_URI`, `INTERNAL_API_KEY`, `CONFIG_ENCRYPTION_KEY`, `SANDBOX_DEFAULT_MODEL: "gpt-5-mini"`, `OPENAI_API_KEY`, `LLAMA_CLOUD_API_KEY`, and `FRONTEND_HOST` (e.g. `https://keystone.asynx.in`).
   - Fill `frontend/.env.cloudrun` with `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_APP_URL`, and the exact same `INTERNAL_API_KEY`.
   *(Leave `PRIVATE_LLM_BASE_URL` blank on Cloud Run unless exposing your Mac mini MLX server publicly over HTTPS via Cloudflare Tunnel / Tailscale Funnel.)*

---

## Step 4 — Deploy Both Services in One Command

```bash
cd /Users/shadowctrl/Documents/code/Asynx/asynx-intelligence
chmod +x deploy/gcp/deploy-ai-cloudrun.sh deploy/gcp/deploy-frontend-cloudrun.sh deploy/gcp/deploy-all.sh
./deploy/gcp/deploy-all.sh
```

`deploy-all.sh` automatically:
1. Builds & deploys `keystone-ai` (`--min-instances=0`),
2. Wires `AI_BACKEND_URL=https://keystone-ai-...a.run.app/api/v1` into `keystone-web`,
3. Builds & deploys `keystone-web` (`--min-instances=0`),
4. Syncs `BACKEND_CORS_ORIGINS` on `keystone-ai`.

---

## Step 5 — Custom Domain (`keystone.asynx.in`) & Verification

1. Map your custom domain to **`keystone-web`** via **Cloud Run → Manage Custom Domains** (or Cloudflare DNS CNAME + HTTPS proxy in front of `keystone-web`). Note: `keystone-ai` does **not** need a public custom domain because only the Next.js server talks to it over `AI_BACKEND_URL` with `X-Internal-API-Key`.
2. Smoke checks:
   - `curl https://<keystone-web-url>/api/health` → `{"status":"ok"}`
   - `curl https://<keystone-ai-url>/api/v1/health` → `{"status":"ok"}`
   - `curl -i https://<keystone-ai-url>/api/v1/org/ai-config` → `401` (confirms internal auth lock is active)
   - Open `/` signed out → interactive **Keystone** landing page loads cleanly; sign in → redirects to `/workspace` and opens `OrganizationGate`.
