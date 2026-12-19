# Keystone by Asynx: B2B Positioning & Messaging Framework

> **Status:** Post-QA Draft Ready for Founder Review (Audited via `ai-pmm-reviewer` & `copy-editing`)  
> **Scope:** Keystone (`keystone.asynx.in`), built and operated by Asynx (`asynx.in`)  
> **Evidence Standard:** Product facts are verified directly from `../frontend/` and `../ai/` source code and Obsidian company records. Missing external metrics, customer quotes, and legal/compliance documents are flagged `[PROOF NEEDED]`.

---

## 1. Executive Summary

Keystone by Asynx is a private company AI workspace built for non-technical founders, managing directors, and operations leaders at `11-250` person businesses handling client contracts, financial packets, clinic operations manuals, or supplier specs. Every file stays isolated inside your organization and department permissions across `12` business formats. Every answer includes clickable page citations and inspectable step-by-step checks. Teams switch freely between a guided evaluation sandbox, their own encrypted OpenAI, Claude (Anthropic), or Grok (xAI) billing keys, and self-hosted chat and indexing servers with automatic model discovery. Asynx plans, builds, and stays accountable after launch with a `4-business-hour` response SLA and zero billing or infrastructure lock-in. (`[PROOF NEEDED: Published DPA / clinical compliance documentation before referencing regulated patient records.]`)

---

## 2. Target Segment & Persona

### Optimizing For (In-Scope)
- **Primary Decision Makers:** Non-technical Founders, CEOs, Managing Directors, COOs, Clinic or Plant Directors, and Operations/Compliance Leads (`11-250` employees) across connected hardware/manufacturing, healthcare operations, legal, financial services, and logistics.
- **Priority Geographies:** UK, EU/DACH (`en`, `de`, `fr`, `es`), UAE & Saudi Arabia GCC (`en`, `ar`), and funded/established Indian companies (`Rs 2L-4L/mo` or `$45-$70/hr` commercial fit).
- **Primary Triggers:**
  - Employees pasting confidential supplier contracts, board packets, or client specs into personal AI browser tabs.
  - Upcoming customer security questionnaires and cross-border data residency questions across GDPR, UK GDPR, or UAE/KSA PDPL (`[PROOF NEEDED: Formal DPA and regional hosting addenda]`).
  - Warm leads and prospective Asynx clients evaluating Asynx's real-world AI and software engineering execution before scoping a build or retainer.
- **What They Optimize For:** Strict separation of files across companies and departments, clickable page citations founders can verify directly before acting, predictable AI billing in the company's own name, and direct accountability from the engineers who built the software.

### Intentionally Out of Scope (Not Optimizing For)
- Individual consumers or solo freelancers looking for a `$20/month` personal chat app.
- Large enterprises (`2,000+` seats) with dedicated internal ML platform teams building custom orchestration in-house.
- Buyers shopping for cheap vendor body-shops or staff augmentation with divided technical ownership.

---

## 3. Real Alternatives (Status Quo & Competitors)

| Alternative | Why Buyers Choose It Today | Where It Breaks for Our ICP |
|---|---|---|
| **Personal AI Tabs (ChatGPT Plus / Claude Free)** | Fast setup; employees already keep accounts open in their browsers. | Company PDFs leave oversight in personal accounts; no department access controls exist; shared logins circulate in team chat; prompts may fall outside company agreements. |
| **Manual Search (Ctrl+F, Shared Drives, Email Threads)** | Familiar; already included inside Google Drive, SharePoint, or email. | Cannot cross-check risk clauses across multi-page contracts, Excel sheets, and slide decks; directors wait on manual staff summaries before board or supplier calls (`[PROOF NEEDED: measured before/after review hours]`). |
| **Single-Vendor Packaged AI Workspaces** | Packaged SaaS onboarding; pre-bundled model access. | Locks files inside the vendor's cloud and usage logs; marks up AI usage bills; blocks teams from switching onto their own billing keys or private servers later. |

---

## 4. Pains, Business Consequences & Jobs to Be Done

- **Concrete Pains:**
  - Staff at `11-250` person companies copy client contracts, pricing, and operational records into personal AI browser tabs with zero department rules.
  - Generic chatbots return confident paragraphs without page numbers, forcing managers to re-read whole PDFs to verify numbers and clauses.
  - Confidential HR, board, or legal documents cannot safely live in a shared folder visible to all staff.
  - Packaged SaaS vendors mark up AI usage fees or lock accounts under vendor-owned billing, while traditional agencies disappear after handoff.
- **Business Consequences:**
  - Missed `90-day` contract cancellation windows, delayed board prep, slower supplier/audit replies, and preventable file exposure that can block an enterprise client deal.
- **Job to Be Done:**
  - *"When my team needs fast answers from sensitive contracts, spreadsheets, or operating manuals, give us one private AI workspace where every claim links to the exact page, sensitive folders stay hidden from the wrong roles, and our company keeps ownership of its AI billing and servers."*
- **Emotional Stakes:**
  - Remove the guesswork over what employees pasted online and whether an AI invented a contract clause. Give directors clickable page excerpts they can check directly (`[PROOF NEEDED: timed verification benchmark]`).

---

## 5. Differentiated Value (Verified Product Capabilities)

Every capability below maps directly to inspected behavior in `../ai/` and `../frontend/`:

| Product Mechanism (Verified in Code) | Buyer Benefit (Plain English) |
|---|---|
| Server-enforced organization auth (`requireTenantAuth`) + per-org `org_{org_id}_` retrieval partitions | **Company-only isolation:** Files, chats, and search indexes stay strictly inside your organization and never cross company lines. |
| Departments (`OrgDepartment`) + `all_members` / `admins_only` visibility + scoped chat picker | **Department boundaries:** Hide sensitive HR, finance, or legal files behind admin permissions while staff search approved folders. |
| Hybrid vector + Postgres full-text search with clickable `[[n]](#source-n)` citations + `Strict Grounding` + collapsible reasoning steps | **Verifiable answers:** Inspect the exact document excerpt, page or section reference, and step-by-step reasoning before acting. |
| `Quality` (layout, tables, XLSX, PPTX, optional OCR) vs `Speed` reading modes across `12` business formats up to `25 MB` | **Reads real business files:** Extracts multi-column PDFs, financial spreadsheets, Word contracts, and slide decks, and skips exact duplicate uploads automatically. |
| Three hosting modes: **Guided Sandbox** (`25` chats/day, `3` PDFs/day up to `40` pages, `10` RPM), **Your AI Keys** (encrypted OpenAI/Anthropic/xAI keys), **Private Server** (multiple self-hosted chat + embedding servers with automatic model listing and manual fallback) | **Free provider & hosting switching:** Start in the guided sandbox, connect encrypted OpenAI, Claude, or Grok keys, or run your own private chat and indexing servers with automatic model discovery. Billing stays in your company's name. |
| Multilingual UI (`en`, `de`, `ar` RTL, `fr`, `es`) + direct founder demo intake (`noreply@asynx.in` + CRM) | **Built for international teams:** English, German, Arabic (full right-to-left layout), French, and Spanish workspaces out of the box. |

---

## 6. Positioning Statement

### Template Version
For non-technical founders, managing directors, and operations leads at `11-250` person companies who want fast answers from internal documents while keeping ownership of company files and AI billing, Keystone by Asynx is a private company AI workspace covering `12` business file formats. Keystone isolates files by organization and department (`admins_only` vs `all_members`), pairs every answer with clickable page citations and inspectable step-by-step checks, and lets teams switch freely between their own encrypted OpenAI, Claude, or Grok keys and self-hosted chat or indexing servers with automatic model discovery, avoiding the data exposure and lock-in of personal AI tabs and packaged SaaS tools while backed by Asynx's `4-business-hour` founder SLA.

### Tightened Version
Keystone by Asynx is a private company AI workspace for non-technical teams of `11-250` people who cannot risk mixing client files or acting on unverified AI summaries. Group `12` business file formats by department, verify every claim against clickable page citations and reasoning steps, and switch freely between the guided sandbox, your own OpenAI, Claude, or Grok keys, or self-hosted servers with automatic model discovery. Asynx plans, builds, and stays accountable after launch with a `4-business-hour` response SLA and zero billing lock-in.

---

## 7. Messaging Pillars (Exactly 3, Distinct & Non-Overlapping)

### Pillar 1: Keep 11–250 Person Teams Out of Personal AI Tabs With Department-Locked Vaults
- **Message:** Move contracts, financials, and operating manuals out of personal browser accounts into one company workspace with department and admin-only permissions.
- **Buyer Pain Addressed:** Staff copying client documents into unmonitored personal tabs or exposing HR and board files inside open shared folders.
- **Business Outcome:** Maintain clean internal file boundaries for customer security reviews without slowing down daily operations.
- **Reason to Believe:** Server-verified organization identity on every request, organization-isolated document search partitions, and `admins_only` vs `all_members` department rules.
- **Copy Direction:** Lead with what changes day one for a founder without an IT security team: controlled folders per department replacing scattered browser logins.

### Pillar 2: Verify Every Claim Across 12 File Formats With Page Citations and Reasoning Steps
- **Message:** Check every AI claim against clickable page citations, table-aware parsing, and a visible reasoning log before signing a contract or approving spend.
- **Buyer Pain Addressed:** Generic chatbots producing smooth summaries that hide broken spreadsheet tables or misread `90-day` renewal traps.
- **Business Outcome:** Catch contract traps, budget footnotes, and compliance gaps faster without re-reading an entire `40-page` PDF from scratch.
- **Reason to Believe:** Hybrid vector plus keyword search anchored to source chunks, `Quality` mode preserving multi-column layouts/XLSX/PPTX, clickable numeric citations, and optional `Strict Grounding` limited to selected files or departments.
- **Copy Direction:** Use concrete board-packet and supplier-contract examples where clicking `[1]` shows the exact excerpt and reasoning path.

### Pillar 3: Switch Between Your Own OpenAI, Claude, or Grok Keys and Self-Hosted Servers With 4-Hour Asynx Support
- **Message:** Start evaluating in a free sandbox, connect your own encrypted AI billing keys, or switch to your own private chat and indexing servers with automatic model discovery.
- **Buyer Pain Addressed:** Packaged SaaS tools marking up AI usage bills, blocking self-hosted hardware, or leaving teams stranded after an agency handoff.
- **Business Outcome:** Keep full ownership of cloud accounts, API keys, and hosting location while working directly with a senior engineering team.
- **Reason to Believe:** Encrypted org key storage for OpenAI, Anthropic, and xAI (zero plaintext browser return), multi-endpoint self-hosted server support with live `/models` discovery, fail-closed routing with no silent fallback, and Asynx's `4-business-hour` founder SLA.
- **Copy Direction:** Anchor ownership explicitly: accounts stay in your company's name, and Asynx engineers answer when something needs attention.

---

## 8. Proof Bank & Gap Register

### Verified Evidence Available Today
- **Product & Technical Proof (Verified in `../frontend/` & `../ai/`):**
  - `12` supported file formats (`.pdf`, `.docx`, `.xlsx`, `.pptx`, `.txt`, `.md`, `.markdown`, `.csv`, `.json`, `.yml`, `.yaml`, `.log`) up to `25 MB` per file, with automatic duplicate file skipping.
  - Guided Sandbox limits enforced atomically: `25` chat requests/day, `3` PDF uploads/day up to `40` pages per PDF, `10` requests/minute.
  - Encrypted organization API key storage (never returned plaintext to the browser), URL security validation, live test verification, and fail-closed routing with no silent fallback to shared models.
  - Automatic `/models` discovery and manual fallback for both private chat endpoints and private embedding servers.
  - Five interface languages (`en`, `de`, `ar` RTL, `fr`, `es`).
- **Asynx Company Proof (Verified in Obsidian `Portfolio Index.md`, `Identity and Positioning.md`, `Commercial Rules.md`, `Objection Handling and Qualification.md`):**
  - `5.0★` rating on Clutch across Asynx engineering engagements.
  - `30+` enterprise client accounts and `100,000+` daily operational records handled on custom Asynx-built production platforms.
  - `< 10-day` live platform takeover track record; production systems delivered across India, UAE, and the UK (keeping client names confidential per `Portfolio Index.md`).
  - `4-business-hour` inbound response SLA.
  - Full client IP and infrastructure account ownership rule (`Commercial Rules.md`).

### Explicit Proof Gaps (`[PROOF NEEDED]`)
- `[PROOF NEEDED: Active Keystone customer deployment count and 2–3 attributed or anonymized buyer quotes specifically using Keystone]`
- `[PROOF NEEDED: Measured before/after time-saved benchmark on document or contract review in Keystone]`
- `[PROOF NEEDED: Published GDPR & UAE/KSA PDPL Data Processing Addendum (DPA), sandbox provider zero-retention addendum, and third-party penetration test summary before placing compliance badges on hero/OG assets]`
- `[PROOF NEEDED: Public Clutch profile URL link to verify the 5.0★ Clutch rating directly from hero/footer]`
- `[PROOF NEEDED: Published, ungated BuildIt (industrial platform) and Healthcare AI case study URLs for warm leads clicking through]`
- `[PROOF NEEDED: Published post-sandbox commercial pricing tiers or fixed pilot sprint pricing aligned with Commercial Rules.md]`

---

## 9. Language Rules & Banned Vocabulary

- **Words to Use:** `11-250 person teams`, `company files`, `department-locked folders`, `admins-only access`, `exact page citations`, `step-by-step check`, `Guided Sandbox`, `your own OpenAI, Claude, or Grok keys`, `private server`, `automatic model discovery`, `4-business-hour founder reply`.
- **Technical Jargon Banned From Public & UI Copy:** `PGVector`, `Fernet`, `HMAC`, `BFF`, `X-Internal-API-Key`, `SSRF`, `SSE`, `pypdf`, `PyMuPDF`, `pdfplumber`, `RRF`, `tsvector`, `SHA-256 deduplication`, `Concurrency 3`, `Clerk org_id`, `MLX`, `vLLM`, `DELIBERATING`, `SSE STREAM COMPLETE`, `perimeter`, `horizontal SaaS`, `telemetry`, `token resale`, `monetized markup`.
- **Banned AI Tells & Marketing Buzzwords (`hard-rules.md` + `ai-tells.md`):**
  - Never write contrast reveals (`"It's not X, it's Y"`, `"Unlike X..."`, `"Not because X. Because Y."`).
  - Never stack negation lists (`"No X, no Y, no Z."`, `"Zero X, zero Y"`).
  - Use **zero em dashes (`—`)** in headlines, subheads, CTAs, subject lines, or social posts; cap at `0-2` across long docs (this suite enforces `0` in all buyer-facing copy).
  - Never claim unheld certifications (`SOC 2`, `ISO 27001`, `HIPAA certified`) or state timing claims (`10 seconds`, `60 seconds`, `in seconds`) without telemetry.
  - Never use: `seamless`, `seamlessly`, `actually`, `robust`, `scalable`, `leverage`, `empower`, `synergy`, `unlock`, `revolutionize`, `game-changing`, `cutting-edge`, `next-gen`, `best-in-class`, `world-class`, `holistic`, `digital transformation`, `one-stop`, `turnkey`, `agency`, `body shop`.
  - Zero exclamation marks anywhere.

---

## 10. Positioning Pressure-Test Summary

| Test | Verdict | Notes |
|---|---|---|
| **Logo-Swap Test** | Pass | Every headline and H1/H2 direction across Pillars 1–3 pairs `11-250` non-tech fit, department visibility (`admins_only`), page-cited reading across `12` formats, free BYOK/self-hosted model switching, and Asynx's `4-business-hour` accountability. Adding Keystone-specific customer proof (`[PROOF NEEDED]`) will strengthen this further. |
| **Segment Test** | Pass | Explicitly targets `11-250` non-technical founders/ops teams and excludes consumers and `2,000+` enterprise ML orgs. |
| **Alternative Test** | Pass | Names personal AI browser tabs, manual Ctrl+F/shared drives, and locked single-vendor SaaS tools. |
| **Outcome Test** | Pass | Connects directly to preventing contract/compliance misses, keeping company billing under org control, and verifying clauses before signing. |
| **Jargon Test** | Pass | Every internal engineering mechanism maps to concrete buyer outcomes with zero IT/crypto terminology. |
