# Keystone by Asynx (`asynx-intelligence`) — Agent Guide

B2B multi-tenant enterprise AI workspace with Clerk organization isolation, encrypted Bring-Your-Own-Key (BYOK) & custom OpenAI-compatible endpoints, Hybrid RAG Knowledge Vault (PostgreSQL + PGVector + FTS), multi-lingual marketing/contact funnel (`en`, `de`, `ar` RTL, `fr`, `es`), and Google Cloud Run deployment.

---

## 1. Repository Layout

- `frontend/` — Next.js `16.1.1` (App Router), React `19.2`, TypeScript, Tailwind CSS `v4`, Zustand `v5`, Zod `v4`, Clerk `v7` (`@clerk/nextjs`), shadcn/Radix UI, `@assistant-ui/react`, `framer-motion`, `lenis`.
  - `src/app/` — App Router pages (`/`, `/workspace`, `/chat/[id]`, `/documents`, `/settings`, `/contact`, `/sign-in`, `/sign-up`), SEO routes (`sitemap.ts`, `robots.ts`, `opengraph-image.tsx`), and authenticated BFF API proxies (`src/app/api/**`).
  - `src/proxy.ts` — Next.js 16 request proxy (Clerk auth & protected routes; note Next.js 16 uses `proxy.ts`, not `middleware.ts`).
  - `src/features/` — Feature modules (`auth/`, `chat/`, `contact/`, `documents/`, `home/`, `landing/`, `settings/`, `showcase/`).
  - `src/stores/` — Zustand stores (`chat/chatStore.ts`, `chat/chatThreadStore.ts`, `chat/activeModelStore.ts`, `org/orgAiConfigStore.ts`, `document/uploadStore.ts`).
  - `src/lib/` — BFF proxy helper (`aiProxy.ts`), Clerk tenant guard (`verifyTenant.ts`), custody tier helpers (`custodyStatus.ts`), error normalization (`apiError.ts`), model preferences (`modelPreferences.ts`).
  - `src/i18n/` — Localization provider (`I18nProvider.tsx`), switcher, and dictionaries (`en`, `de`, `ar`, `fr`, `es`).
- `ai/` — FastAPI backend (Python `>=3.12`, managed via `uv` + `uv.lock`).
  - `app/main.py` & `app/api/main.py` — FastAPI app entrypoint & `/api/v1` router.
  - `app/api/deps/tenant.py` — Verifies `X-Internal-API-Key` + Clerk-forwarded tenant headers (`X-Org-ID`, `X-User-ID`, `X-Org-Role`).
  - `app/api/routes/` — `health.py`, `chat.py`, `chat_history.py`, `org_config.py`, `rag.py`, `contact.py`.
  - `app/core/org_ai_config.py` — Fernet encryption, tri-state secret/endpoint persistence, SSRF-safe `/models` auto-discovery, live connection probing, and credential redaction.
  - `app/core/llm.py` — Multi-provider LangChain routing (`openai`, `anthropic`, `xai`, `private` custom endpoints).
  - `app/core/rag/` — Strategy parsers (`parsers/`), NUL-safe chunker (`chunker.py`), PGVector store (`__init__.py`), and Knowledge Vault hybrid dense + Postgres `tsvector` RRF search (`vault_service.py`).
  - `alembic/` — SQLAlchemy/Alembic schema migrations.
- `deploy/gcp/` — Google Cloud Run deployment scripts and Cloud Build specs (`cloudbuild.ai.yaml`, `cloudbuild.frontend.yaml`, `deploy-*.sh`).
- `backend/` — Empty placeholder (`.gitkeep` only); the active Python backend is `ai/`.

---

## 2. Package Managers, Dev Loop & Verification Commands

- **Node & pnpm:** Node `>=26` (`.nvmrc`) and `pnpm@12.29.0` (Turborepo workspace across root, `frontend/`, and `ai/`).
  - Local dev (both apps): `pnpm dev`
  - Frontend typecheck: `pnpm --filter frontend exec tsc --noEmit`
  - Frontend production build: `pnpm --filter frontend build` (uses `next build --webpack`)
  - Frontend lint: `pnpm --filter frontend lint`
- **Python & `uv` (`ai/`):**
  - Install/sync env: `uv --directory ai sync`
  - Lock check / update after editing `ai/pyproject.toml`: `uv --directory ai lock --check` / `uv --directory ai lock`
  - Alembic head check & upgrade: `uv --directory ai run alembic heads` / `uv --directory ai run alembic upgrade head`
  - Bytecode compile check: `uv --directory ai run python -m py_compile app/main.py ...`
  - AI dev server: `uv --directory ai run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`
- **Two-Environment Convention:** `.env.development.local` holds local development values (`ENVIRONMENT=development` / `NODE_ENV=development`); `.env` holds production values. Never read, print, or commit `.env*` secret files—only update `.env*.example` templates.

---

## 3. Installed Repo Skills & Documentation (Read Before Coding)

This repository includes local skills under `.agents/skills/` (tracked in `skills-lock.json`) and version-matched Next.js 16 docs under `.next-docs/`:

- **Before editing `frontend/` Next.js routes, Proxy, metadata, caching, or builds:** Search `.next-docs/` (index below) and load relevant skills:
  - `.agents/skills/next-performance/SKILL.md`
  - `.agents/skills/next-bundle-optimizer/SKILL.md`
  - `.agents/skills/next-dev-loop/SKILL.md`
  - `.agents/skills/next-cache-components-adoption/SKILL.md` / `.agents/skills/next-cache-components-optimizer/SKILL.md`
  - `.agents/skills/next-partial-prefetching-adoption/SKILL.md` / `.agents/skills/next-partial-prefetching-optimizer/SKILL.md`
- **Before editing React components, hooks, or Zustand consumers:**
  - `.agents/skills/vercel-react-best-practices/SKILL.md` (waterfalls, bundle size, memo/re-render safety, client/server split)
  - `.agents/skills/vercel-composition-patterns/SKILL.md` (React 19 patterns, avoiding boolean prop proliferation)
- **Before editing `ai/` FastAPI routes, Pydantic v2 schemas, or dependencies:**
  - `.agents/skills/fastapi/SKILL.md` (and `.agents/skills/fastapi/references/*.md`)
- **Test runner tuning (if Storm suite is used):**
  - `.agents/skills/storm-concurrency/SKILL.md`

---

## 4. Non-Negotiable Architecture & Reliability Rules

1. **Strict Tenant Isolation:** BFF handlers in `frontend/src/app/api/**` must call `requireTenantAuth()` and forward via `proxyToAiBackend` (`aiProxy.ts`). FastAPI routes must resolve identity strictly from `TenantContext` (`get_tenant_context` / `require_org_admin`), never trusting client body/form `org_id` or `user_id`.
2. **Fail-Closed Credential Custody:** Never return plaintext API keys or bearer tokens from `ai/` to `frontend/`, encrypt secrets at rest with Fernet, run error strings through `redact_credentials`, and validate endpoint URLs/IPs with `_validate_and_resolve_ssrf_url`.
3. **Org Model Synchronization (Avoid `404` Model Mismatches):** Never dispatch `/chat/stream`, `/documents` "Ask in chat", or starter threads with an unverified default (`gpt-5-mini`) while org config is loading. Resolve the active model against loaded org config (`resolveOrgChatModel` / `useOrgAiAvailability`) and `encodeURIComponent(...)` when putting model IDs in query strings.
4. **Postgres & PGVector Safety:** Strip NUL (`0x00`) bytes via `sanitize_pg_text` / `sanitize_metadata` before DB or vector writes, keep `PGVector` initialization serialized via `_PGVECTOR_INIT_LOCK`, and always chain new Alembic migrations onto `uv --directory ai run alembic heads`.
5. **Zustand Selector & Render Stability:** Never return newly allocated arrays/objects (such as `?? []` or `?? {}`) inside Zustand selectors—use stable module-level constants (`EMPTY_THREAD_MESSAGES`, `DEFAULT_CHAT_CONTEXT_SCOPE`) to prevent React `Maximum update depth exceeded` loops.
6. **RTL & Multilingual Support:** Landing, auth, and contact UI copy lives in `frontend/src/i18n/dictionaries/` (`en`, `de`, `ar`, `fr`, `es`) and must use Tailwind logical spacing/border utilities (`ps-`, `pe-`, `ms-`, `me-`, `border-s`, `border-e`, `text-start`, `text-end`) so Arabic (`dir="rtl"`) renders cleanly.

## Marketing & SEO Handoff

- Approved positioning, landing page copy, and SEO specs live in `GTM/briefs/`.
- When updating marketing pages (`src/app/page.tsx`, metadata, OG images, `sitemap.ts`, `robots.ts`, or JSON-LD), follow `GTM/briefs/` for copy/keywords and consult `./.next-docs` (`14-metadata-and-og-images.mdx`, `json-ld.mdx`, `01-metadata/`) for Next.js 16 implementation.

---

<!-- NEXT-AGENTS-MD-START -->[Next.js Docs Index]|root: ./.next-docs|STOP. What you remember about Next.js is WRONG for this project. Always search docs and read before any task.|If docs missing, run this command from this file's directory: npx @next/codemod agents-md --output AGENTS.md|01-app/01-getting-started:{01-installation.mdx,02-project-structure.mdx,03-layouts-and-pages.mdx,04-linking-and-navigating.mdx,05-server-and-client-components.mdx,06-cache-components.mdx,07-fetching-data.mdx,08-updating-data.mdx,09-caching-and-revalidating.mdx,10-error-handling.mdx,11-css.mdx,12-images.mdx,13-fonts.mdx,14-metadata-and-og-images.mdx,15-route-handlers.mdx,16-proxy.mdx,17-deploying.mdx,18-upgrading.mdx}|01-app/02-guides:{analytics.mdx,authentication.mdx,backend-for-frontend.mdx,caching.mdx,ci-build-caching.mdx,content-security-policy.mdx,css-in-js.mdx,custom-server.mdx,data-security.mdx,debugging.mdx,draft-mode.mdx,environment-variables.mdx,forms.mdx,incremental-static-regeneration.mdx,instrumentation.mdx,internationalization.mdx,json-ld.mdx,lazy-loading.mdx,local-development.mdx,mcp.mdx,mdx.mdx,memory-usage.mdx,multi-tenant.mdx,multi-zones.mdx,open-telemetry.mdx,package-bundling.mdx,prefetching.mdx,production-checklist.mdx,progressive-web-apps.mdx,redirecting.mdx,sass.mdx,scripts.mdx,self-hosting.mdx,single-page-applications.mdx,static-exports.mdx,tailwind-v3-css.mdx,third-party-libraries.mdx,videos.mdx}|01-app/02-guides/migrating:{app-router-migration.mdx,from-create-react-app.mdx,from-vite.mdx}|01-app/02-guides/testing:{cypress.mdx,jest.mdx,playwright.mdx,vitest.mdx}|01-app/02-guides/upgrading:{codemods.mdx,version-14.mdx,version-15.mdx,version-16.mdx}|01-app/03-api-reference:{07-edge.mdx,08-turbopack.mdx}|01-app/03-api-reference/01-directives:{use-cache-private.mdx,use-cache-remote.mdx,use-cache.mdx,use-client.mdx,use-server.mdx}|01-app/03-api-reference/02-components:{font.mdx,form.mdx,image.mdx,link.mdx,script.mdx}|01-app/03-api-reference/03-file-conventions/01-metadata:{app-icons.mdx,manifest.mdx,opengraph-image.mdx,robots.mdx,sitemap.mdx}|01-app/03-api-reference/03-file-conventions:{default.mdx,dynamic-routes.mdx,error.mdx,forbidden.mdx,instrumentation-client.mdx,instrumentation.mdx,intercepting-routes.mdx,layout.mdx,loading.mdx,mdx-components.mdx,not-found.mdx,page.mdx,parallel-routes.mdx,proxy.mdx,public-folder.mdx,route-groups.mdx,route-segment-config.mdx,route.mdx,src-folder.mdx,template.mdx,unauthorized.mdx}|01-app/03-api-reference/04-functions:{after.mdx,cacheLife.mdx,cacheTag.mdx,connection.mdx,cookies.mdx,draft-mode.mdx,fetch.mdx,forbidden.mdx,generate-image-metadata.mdx,generate-metadata.mdx,generate-sitemaps.mdx,generate-static-params.mdx,generate-viewport.mdx,headers.mdx,image-response.mdx,next-request.mdx,next-response.mdx,not-found.mdx,permanentRedirect.mdx,redirect.mdx,refresh.mdx,revalidatePath.mdx,revalidateTag.mdx,unauthorized.mdx,unstable_cache.mdx,unstable_noStore.mdx,unstable_rethrow.mdx,updateTag.mdx,use-link-status.mdx,use-params.mdx,use-pathname.mdx,use-report-web-vitals.mdx,use-router.mdx,use-search-params.mdx,use-selected-layout-segment.mdx,use-selected-layout-segments.mdx,userAgent.mdx}|01-app/03-api-reference/05-config/01-next-config-js:{adapterPath.mdx,allowedDevOrigins.mdx,appDir.mdx,assetPrefix.mdx,authInterrupts.mdx,basePath.mdx,browserDebugInfoInTerminal.mdx,cacheComponents.mdx,cacheHandlers.mdx,cacheLife.mdx,compress.mdx,crossOrigin.mdx,cssChunking.mdx,devIndicators.mdx,distDir.mdx,env.mdx,expireTime.mdx,exportPathMap.mdx,generateBuildId.mdx,generateEtags.mdx,headers.mdx,htmlLimitedBots.mdx,httpAgentOptions.mdx,images.mdx,incrementalCacheHandlerPath.mdx,inlineCss.mdx,isolatedDevBuild.mdx,logging.mdx,mdxRs.mdx,onDemandEntries.mdx,optimizePackageImports.mdx,output.mdx,pageExtensions.mdx,poweredByHeader.mdx,productionBrowserSourceMaps.mdx,proxyClientMaxBodySize.mdx,reactCompiler.mdx,reactMaxHeadersLength.mdx,reactStrictMode.mdx,redirects.mdx,rewrites.mdx,sassOptions.mdx,serverActions.mdx,serverComponentsHmrCache.mdx,serverExternalPackages.mdx,staleTimes.mdx,staticGeneration.mdx,taint.mdx,trailingSlash.mdx,transpilePackages.mdx,turbopack.mdx,turbopackFileSystemCache.mdx,typedRoutes.mdx,typescript.mdx,urlImports.mdx,useLightningcss.mdx,viewTransition.mdx,webVitalsAttribution.mdx,webpack.mdx}|01-app/03-api-reference/05-config:{02-typescript.mdx,03-eslint.mdx}|01-app/03-api-reference/06-cli:{create-next-app.mdx,next.mdx}|02-pages/01-getting-started:{01-installation.mdx,02-project-structure.mdx,04-images.mdx,05-fonts.mdx,06-css.mdx,11-deploying.mdx}|02-pages/02-guides:{analytics.mdx,authentication.mdx,babel.mdx,ci-build-caching.mdx,content-security-policy.mdx,css-in-js.mdx,custom-server.mdx,debugging.mdx,draft-mode.mdx,environment-variables.mdx,forms.mdx,incremental-static-regeneration.mdx,instrumentation.mdx,internationalization.mdx,lazy-loading.mdx,mdx.mdx,multi-zones.mdx,open-telemetry.mdx,package-bundling.mdx,post-css.mdx,preview-mode.mdx,production-checklist.mdx,redirecting.mdx,sass.mdx,scripts.mdx,self-hosting.mdx,static-exports.mdx,tailwind-v3-css.mdx,third-party-libraries.mdx}|02-pages/02-guides/migrating:{app-router-migration.mdx,from-create-react-app.mdx,from-vite.mdx}|02-pages/02-guides/testing:{cypress.mdx,jest.mdx,playwright.mdx,vitest.mdx}|02-pages/02-guides/upgrading:{codemods.mdx,version-10.mdx,version-11.mdx,version-12.mdx,version-13.mdx,version-14.mdx,version-9.mdx}|02-pages/03-building-your-application/01-routing:{01-pages-and-layouts.mdx,02-dynamic-routes.mdx,03-linking-and-navigating.mdx,05-custom-app.mdx,06-custom-document.mdx,07-api-routes.mdx,08-custom-error.mdx}|02-pages/03-building-your-application/02-rendering:{01-server-side-rendering.mdx,02-static-site-generation.mdx,04-automatic-static-optimization.mdx,05-client-side-rendering.mdx}|02-pages/03-building-your-application/03-data-fetching:{01-get-static-props.mdx,02-get-static-paths.mdx,03-forms-and-mutations.mdx,03-get-server-side-props.mdx,05-client-side.mdx}|02-pages/03-building-your-application/06-configuring:{12-error-handling.mdx}|02-pages/04-api-reference:{06-edge.mdx,08-turbopack.mdx}|02-pages/04-api-reference/01-components:{font.mdx,form.mdx,head.mdx,image-legacy.mdx,image.mdx,link.mdx,script.mdx}|02-pages/04-api-reference/02-file-conventions:{instrumentation.mdx,proxy.mdx,public-folder.mdx,src-folder.mdx}|02-pages/04-api-reference/03-functions:{get-initial-props.mdx,get-server-side-props.mdx,get-static-paths.mdx,get-static-props.mdx,next-request.mdx,next-response.mdx,use-report-web-vitals.mdx,use-router.mdx,userAgent.mdx}|02-pages/04-api-reference/04-config/01-next-config-js:{adapterPath.mdx,allowedDevOrigins.mdx,assetPrefix.mdx,basePath.mdx,bundlePagesRouterDependencies.mdx,compress.mdx,crossOrigin.mdx,devIndicators.mdx,distDir.mdx,env.mdx,exportPathMap.mdx,generateBuildId.mdx,generateEtags.mdx,headers.mdx,httpAgentOptions.mdx,images.mdx,isolatedDevBuild.mdx,onDemandEntries.mdx,optimizePackageImports.mdx,output.mdx,pageExtensions.mdx,poweredByHeader.mdx,productionBrowserSourceMaps.mdx,proxyClientMaxBodySize.mdx,reactStrictMode.mdx,redirects.mdx,rewrites.mdx,serverExternalPackages.mdx,trailingSlash.mdx,transpilePackages.mdx,turbopack.mdx,typescript.mdx,urlImports.mdx,useLightningcss.mdx,webVitalsAttribution.mdx,webpack.mdx}|02-pages/04-api-reference/04-config:{01-typescript.mdx,02-eslint.mdx}|02-pages/04-api-reference/05-cli:{create-next-app.mdx,next.mdx}|03-architecture:{accessibility.mdx,fast-refresh.mdx,nextjs-compiler.mdx,supported-browsers.mdx}|04-community:{01-contribution-guide.mdx,02-rspack.mdx}<!-- NEXT-AGENTS-MD-END -->
