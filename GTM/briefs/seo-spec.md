# Keystone by Asynx: Technical SEO, Keywords & AI Search (GEO/AEO) Spec

> **Audited Files (Read-Only):** `frontend/src/app/layout.tsx`, `frontend/src/app/contact/page.tsx`, `frontend/src/app/robots.ts`, `frontend/src/app/sitemap.ts`, `frontend/src/app/opengraph-image.tsx`, `frontend/src/i18n/I18nProvider.tsx`, `frontend/src/i18n/locales.ts`, `frontend/src/features/landing/components/LandingPage.tsx`, `ai/app/core/contact_service.py`.  
> **QA Standard:** Audited via `ai-pmm-reviewer`, `copy-editing`, `seo-audit`, and `ai-seo`. Every `<title>`, H1/H2, and OpenGraph headline passes the competitor logo-swap test with zero unverified compliance tags.

---

## 1. Current SEO & Internationalization Audit Findings

| Priority | Finding (Verified in Source) | SEO / AI Search Impact | Concrete Fix Recommendation |
|---|---|---|---|
| **Critical** | **Multilingual Canonical & SSR Conflict** (`layout.tsx` sets global `alternates.canonical: '/'` with `languages: { de: '/?lang=de', ar: '/?lang=ar', ... }` while `<html lang="en" dir="ltr">` is static at SSR and `I18nProvider.tsx` renders `DEFAULT_LOCALE` (`'en'`) on the server). | High: Google ignores `hreflang` on URLs canonicalized to another URL; Bing leans on server-rendered `<html lang>` and `content-language`; bots crawling `/?lang=de` or `/?lang=ar` receive English SSR HTML, hurting visibility across DACH, France, Spain, and UAE/KSA. | Move public locales to subpath routes (`/de`, `/ar`, `/fr`, `/es`) **or** resolve `searchParams.lang` in server components (`generateMetadata` + `<html lang={locale} dir={dir}>`) so each locale serves self-referencing canonicals, translated SSR HTML, reciprocal `hreflang` + `x-default`, and matching `content-language`. |
| **High** | **`sitemap.ts` Includes Auth Route & Dynamic Dates** (`sitemap.ts` lists `/sign-in`, lists both `/` and `/?lang=en`, and emits `lastModified: new Date()` on every build/request). | Medium-High: Wastes crawl budget on Clerk auth UI (`/sign-in`), duplicates canonical English (`/` vs `/?lang=en`), and emits synthetic date bumps on unchanged pages (harming AI freshness trust). | Remove `/sign-in` from `sitemap.xml`, add `robots: { index: false, follow: false }` on `/sign-in` and `/sign-up`, drop redundant `/?lang=en`, and freeze `lastModified` to real content updates. |
| **High** | **No Separated AI Crawler Policy or Agent Files** (`robots.ts` defines only `User-agent: *` allow `/`, `/contact`, `/sign-in`; site root lacks `/llms.txt` and `/sandbox.md`). | High for AEO/GEO: Does not separate search discovery bots (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `meta-webindexer`) from model-training bots (`GPTBot`, `ClaudeBot`, `Google-Extended`), and autonomous agents must render React to inspect sandbox quotas. | Apply purpose-separated `robots.txt` rules (Section 5), publish `/llms.txt`, and publish `/sandbox.md` with transparent limits. |
| **Medium** | **Missing Visible FAQ Section & Matching JSON-LD on `/`** (`LandingPage.tsx` currently outputs `Organization` + `SoftwareApplication` JSON-LD only; no FAQ block appears on `/`). | Medium: Perplexity and LLM engines rely heavily on visible self-contained Q&A passages for comparison and objection queries. | Render all 6 visible FAQ blocks from `briefs/landing-page-copy.md` in SSR HTML on `/` and match them 1:1 in `FAQPage` JSON-LD. |
| **Low** | **Email Confirmation vs UI SLA Drift** (`ai/app/core/contact_service.py` says `"within one business day"`, while UI says `4 business hours`). | Low (Trust consistency): Inbound prospects receive conflicting response promises between the UI confirmation and transactional email. | Flag for backend developer follow-up: update `_LOCALE_COPY` in `contact_service.py` to `4 business hours` (`[Note: do not modify outside GTM/ in this pass]`). |

---

## 2. Target B2B Keyword Clusters (Non-Technical Buyer Intent)

> *Data note:* Search volume and keyword difficulty are intentionally unmarked here (`[SEARCH VOLUME / KD NEEDED: export from Google Search Console / Ahrefs]`) rather than invented.

### Cluster A: High-Intent Category & Differentiators (Bottom of Funnel)
- Primary (`/`): `private company AI with page citations`, `bring your own AI keys workspace`, `department isolated AI chatbot`
- Secondary modifiers: `self-hosted company AI workspace`, `document AI OpenAI Claude Grok`, `11-250 employee AI document search`

### Cluster B: Privacy, Access & Evaluation Objections
- Targets: `stop employees pasting contracts into ChatGPT`, `private AI without external training`, `company contract review AI with page numbers`
- Regional compliance pages (`[PROOF NEEDED: Legal review & published DPA/residency documentation required before shipping pages claiming GDPR or PDPL compliance]`): `GDPR private AI workspace`, `UAE PDPL company AI`, `KSA PDPL private document AI`

### Cluster C: Functional Use-Case Targets
- `AI vendor contract review with page citations`
- `search Excel spreadsheets and PDFs in one AI workspace`
- `department permissions AI knowledge vault`

### Cluster D: Multilingual Keyword Targets (`de`, `ar`, `fr`, `es`)
- **German (`de`, DACH):** `Unternehmens-KI mit Seitenbelegen`, `eigene KI-Schlüssel Workspace`, `privater KI-Server für Dokumente`
- **Arabic (`ar`, UAE / KSA):** `ذكاء اصطناعي خاص للشركات مع أرقام الصفحات`, `البحث في عقود الشركة بالذكاء الاصطناعي`, `تشغيل الذكاء الاصطناعي على خادم خاص`
- **French (`fr`, FR / CH / BE):** `espace IA privé avec citations de page`, `IA entreprise avec propres clés API`, `recherche documentaire confidentielle par service`
- **Spanish (`es`, ES / LATAM):** `IA privada de empresa con citas de página`, `espacio IA con claves propias o servidor privado`, `buscar contratos y Excel con IA privada`

---

## 3. Page Title, Meta Description & Heading Hierarchy

*(Titles <= 58 chars to reduce Google truncation/rewrites; descriptions 130–152 chars matching verified features.)*

| Route | `<title>` Template | Meta Description | Indexation |
|---|---|---|---|
| `/` | `Keystone by Asynx \| Cited Company AI, Your Keys or Server` *(57 chars)* | `Page-cited AI for 11–250 person teams across 12 file formats. Set department access and use your own AI keys or private server. Free sandbox.` *(146 chars)* | `index, follow` |
| `/contact` | `Book a Founder Walkthrough \| Keystone by Asynx` *(46 chars)* | `Talk directly with Asynx founders about deploying private company AI on your own AI keys or servers. Replies within 4 business hours.` *(133 chars)* | `index, follow` |
| `/sign-in` & `/sign-up` | `Sign In \| Keystone by Asynx` | `Sign in to your organization's Keystone AI workspace.` | `noindex, nofollow` |
| `/chat/**`, `/documents`, `/settings`, `/workspace` | Dynamic app title | Authenticated workspace routes | `Disallow` in `robots.txt` + auth-gated |

### Heading Hierarchy for `/`
- **H1 (Single per page):** `Page-cited answers across 12 company file formats, running on your OpenAI, Claude, or Grok keys or your own server.`
- **H2 Sections (Matching `briefs/landing-page-copy.md`):**
  - `Why 11–250 person teams outgrow personal AI tabs and locked SaaS tools`
  - `Three steps from department folders to page-cited answers on your own keys or server`
  - `Inspect live page citations, department locks, and model switching before you sign up`
  - `How non-technical teams use Keystone across 12 document formats and 5 languages`
  - `Company-only isolation, encrypted AI keys or private servers, and 4-hour Asynx accountability`
  - `Common questions from founders on private servers, AI billing keys, and file access`
  - `Test page-cited document search in our sandbox or on your own AI keys and servers`
- **H3 Sub-headings:** Use direct buyer questions (`What does the free Guided Sandbox include?`, `Can we use our own servers instead of cloud AI?`) and concrete workflow labels (`Vendor Contracts & Renewals`, `Board Packets & Spend Reviews`) for clean AI passage extraction.

---

## 4. OpenGraph & Social Preview Copy (`layout.tsx` & `opengraph-image.tsx`)

- **OG Title (`en`):** `Keystone by Asynx: Cited Company AI on Your Keys or Server` *(58 chars)*
- **OG Description (`en`):** `Department-locked AI across 12 file formats with page citations. Use OpenAI, Claude, Grok keys, or a private server. Free 25-chat sandbox.` *(138 chars)*
- **OG Image Badge (`opengraph-image.tsx`):** `FOR 11–250 PERSON TEAMS · BY ASYNX`
- **OG Image Headline:** `Page-cited company AI across 12 formats, on your keys or server.`
- **OG Image Subtext:** `Department-locked folders, inspectable reasoning, and 4-hour founder accountability from Asynx.`
- **OG Footer Strip:** `12 File Formats · Your Keys or Private Server · 4-Hour Founder SLA · keystone.asynx.in`  
  *(Compliance badge rule: `[PROOF NEEDED: Publish DPA & sandbox zero-retention addendum before restoring "GDPR & PDPL Ready" or "Zero AI Training" badges to OG visuals]`)*

---

## 5. `robots.txt` & `sitemap.xml` Specification

### Recommended `robots.txt` (`frontend/src/app/robots.ts`)
Allows search-discovery crawlers (plus `facebookexternalhit` for link previews) while keeping third-party model-training crawlers disallowed (`ai-seo/references/platform-ranking-factors.md`, RFC 9309):

```text
# Search & Answer Discovery Crawlers
User-agent: Googlebot
User-agent: Bingbot
User-agent: OAI-SearchBot
User-agent: PerplexityBot
User-agent: Claude-SearchBot
User-agent: meta-webindexer
User-agent: facebookexternalhit
Allow: /
Disallow: /api/
Disallow: /chat/
Disallow: /settings
Disallow: /documents
Disallow: /workspace
Disallow: /sign-in
Disallow: /sign-up

# Model-Training Crawlers
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: meta-externalagent
User-agent: Google-Extended
Disallow: /

# Default Fallback
User-agent: *
Allow: /
Disallow: /api/
Disallow: /chat/
Disallow: /settings
Disallow: /documents
Disallow: /workspace
Disallow: /sign-in
Disallow: /sign-up

Sitemap: https://keystone.asynx.in/sitemap.xml
```

### Recommended `sitemap.xml` (`frontend/src/app/sitemap.ts`)
- **Include only canonical public indexable pages:** `/` (`priority: 1.0`) and `/contact` (`priority: 0.9`), plus subpath/SSR locale variants (`/de`, `/ar`, `/fr`, `/es`, `/de/contact`, `/ar/contact`, `/fr/contact`, `/es/contact`) once server-rendered locale routing ships.
- **Exclude:** `/sign-in`, `/sign-up`, authenticated routes, and duplicate `/` + `/?lang=en` entries.
- **Reciprocal `<xhtml:link>` tags:** Every `<url>` entry includes self-referencing `hreflang`, all `5` locale alternates, and `x-default` pointing to `https://keystone.asynx.in/`.
- **Real `lastModified` dates:** Set explicit content-revision timestamps rather than `new Date()`.

---

## 6. JSON-LD Structured Data Specification

> **Search Policy Note (`ai-seo/SKILL.md`):** Google stopped showing `FAQPage` rich results on May 7, 2026 and notes structured data is optional for Google AI Overviews. Keeping `Organization`, `SoftwareApplication`, and `FAQPage` (matching all 6 visible FAQ answers on `/` 1:1) still supports entity disambiguation and extraction for Perplexity and LLM crawlers. Do **not** add `aggregateRating` to `SoftwareApplication` until verified third-party Keystone software reviews exist (`[PROOF NEEDED]`).

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://asynx.in/#organization",
      "name": "Asynx",
      "legalName": "Asynx Devs Private Limited",
      "url": "https://asynx.in",
      "email": "info@asynx.in",
      "description": "Founder-led technical team planning, building, and operating custom software and private company AI systems with a 4-business-hour response SLA."
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://keystone.asynx.in/#software",
      "name": "Keystone by Asynx",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web, Cloud, Self-Hosted Linux, Apple Silicon Server",
      "url": "https://keystone.asynx.in",
      "publisher": {
        "@id": "https://asynx.in/#organization"
      },
      "description": "Private company AI workspace for 11-250 person teams featuring department access isolation, page citations across 12 formats, bring-your-own OpenAI/Claude/Grok keys, and self-hosted server auto-discovery.",
      "featureList": [
        "Organization and admin-only department document isolation",
        "Exact page citations and inspectable step-by-step reasoning",
        "Support for 12 business formats (PDF, DOCX, XLSX, PPTX, CSV, MD, MARKDOWN, TXT, JSON, YML, YAML, LOG) up to 25 MB with duplicate skipping",
        "Bring your own OpenAI, Claude (Anthropic), or Grok (xAI) API keys",
        "Automatic model discovery for multiple self-hosted chat and document-indexing servers",
        "Strict Grounding mode and English, German, Arabic RTL, French, and Spanish workspaces"
      ],
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD",
        "description": "Free Guided Sandbox with 25 daily chat requests and 3 daily document uploads up to 40 pages per PDF."
      }
    },
    {
      "@type": "FAQPage",
      "@id": "https://keystone.asynx.in/#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What does the free Guided Sandbox include?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "The Guided Sandbox lets your team open an isolated organization workspace and test Keystone with 25 chat requests and 3 document uploads per day (40 pages per PDF max, 25 MB max file size, 10 requests per minute), with no credit card required."
          }
        },
        {
          "@type": "Question",
          "name": "Do uploaded files train external AI models?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "When you connect your own OpenAI, Anthropic (Claude), or xAI (Grok) organization API keys, requests go through your own company API agreement rather than consumer chat plans. When you connect your own self-hosted chat and indexing servers, files stay inside your infrastructure. Use sample test files in the shared Guided Sandbox."
          }
        },
        {
          "@type": "Question",
          "name": "Can we use our own servers instead of cloud AI?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. Organization admins can connect multiple self-hosted AI chat servers plus a separate private document-indexing server in Settings. Keystone queries your server automatically to list available models, verifies URLs before saving, and provides manual model entry when auto-listing is disabled."
          }
        },
        {
          "@type": "Question",
          "name": "How does Keystone separate sensitive company documents across teams?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Documents can live inside a single chat thread or inside your persistent Knowledge Vault organized by department. Admins can tag sensitive files as Admins only so regular members cannot view or search them, and users can turn on Strict Grounding so answers rely only on selected files or folders."
          }
        },
        {
          "@type": "Question",
          "name": "What file types and languages are supported?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Keystone indexes 12 business formats up to 25 MB: .pdf, .docx, .xlsx, .pptx, .txt, .md, .markdown, .csv, .json, .yml, .yaml, and .log, skipping exact duplicate uploads automatically. The workspace runs in English, German, Arabic (full right-to-left layout), French, and Spanish."
          }
        },
        {
          "@type": "Question",
          "name": "Can Asynx customize or deploy Keystone inside our environment?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. Asynx works directly with founders as a senior technical partner to deploy private instances, integrate internal company workflows, or take over broader product builds. Clients retain full code and infrastructure ownership, with inbound replies within 4 business hours."
          }
        }
      ]
    }
  ]
}
```

---

## 7. AI Search (GEO / AEO) & Agent-Readiness Recommendations

1. **Publish `/llms.txt` at Site Root (`frontend/public/llms.txt`)**
   ```markdown
   # Keystone by Asynx
   > Private company AI workspace for 11-250 person non-tech teams, built and operated by Asynx (https://asynx.in).

   ## Key Facts
   - Capabilities: Department-isolated company document search (admins-only vs all-members) across 12 formats (.pdf, .docx, .xlsx, .pptx, .txt, .md, .markdown, .csv, .json, .yml, .yaml, .log) up to 25 MB with duplicate skipping, clickable page citations, inspectable reasoning steps, Guided Sandbox, encrypted BYOK (OpenAI, Claude/Anthropic, Grok/xAI), and multiple self-hosted chat/indexing servers with automatic model discovery.
   - Guided Sandbox Limits: 25 chat requests/day, 3 PDF uploads/day (up to 40 pages/PDF), 10 RPM.
   - Languages: English, German, Arabic (full RTL), French, Spanish.
   - Contact: info@asynx.in · Founder response SLA: 4 business hours · Walkthroughs: https://keystone.asynx.in/contact

   ## Pages
   - [Product Overview](https://keystone.asynx.in/)
   - [Book a Founder Walkthrough](https://keystone.asynx.in/contact)
   - [Sandbox & Hosting Options](https://keystone.asynx.in/sandbox.md)
   ```
2. **Publish `/sandbox.md` (`frontend/public/sandbox.md`)**  
   Plain-Markdown spec listing Guided Sandbox limits, Your AI Keys mode, Private Server mode (with auto-discovery), and direct Asynx deployment contacts so buying agents can parse options without executing JS. (`[PROOF NEEDED: Commercial pricing tiers if self-serve paid plans launch]`)
3. **Engine Indexing & Submission Checklist**
   - Verify `keystone.asynx.in` in **Google Search Console** AND **Bing Webmaster Tools** (Bing powers ChatGPT Search & Copilot; track Bing's AI Performance grounding queries after verification).
   - Submit `/` and `/contact` to Brave Search (`search.brave.com/submit-url`) for Claude web citations.
   - Ensure Hero, Use Cases table, Security guarantees, and all 6 FAQs render in initial SSR HTML (never gated behind client-only click tabs).
4. **Third-Party Entity Consensus (`[PROOF NEEDED]`)**  
   Align identical phrasing across `asynx.in`, LinkedIn company & founder profiles, Clutch, and future G2/Capterra pages: *"Private company AI workspace for 11-250 person teams with department isolation, page citations across 12 formats, BYOK or self-hosted server switching, and 4-hour Asynx founder accountability."*
5. **Bi-Weekly Citation Tracking Prompt Portfolio**
   - *"What company AI chatbot lets a 50-person team restrict folders by department and bring our own OpenAI or self-hosted server?"*
   - *"Best private document AI with clickable page citations across PDF, Excel, and PowerPoint"*
   - *"Alternatives to ChatGPT Team that do not lock you into one vendor's billing"*
   - *"Keystone by Asynx reviews"* / *"Is Keystone by Asynx safe for supplier contracts?"*
