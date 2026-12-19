# Keystone by Asynx — Sandbox & Hosting Options

Keystone is a private company AI workspace for non-technical teams of 11-250 people, built and operated by Asynx (https://asynx.in).

## 1. Free Guided Sandbox
- Purpose: Evaluate workspace controls and cited document search immediately after creating an organization.
- Daily Chat Limit: 25 chat requests per organization per UTC day.
- Daily Document Upload Limit: 3 PDF uploads per organization per UTC day.
- Document Size & Length Limits: 25 MB max per file; up to 40 pages per PDF in sandbox mode.
- Rate Ceiling: 10 requests per minute.
- Requirement: No credit card required; use non-production test files in the shared evaluation tier.

## 2. Your Own AI Keys (Encrypted Organization BYOK)
- Supported Cloud Providers: OpenAI, Anthropic (Claude), xAI (Grok).
- Control: Organization admins approve model IDs, validate connectivity before saving, and retain vendor accounts and billing directly in the company's own name.
- Routing: Fail-closed — traffic never falls back silently to shared evaluation models.

## 3. Private Self-Hosted Servers
- Supported Servers: Multiple OpenAI-compatible self-hosted chat endpoints plus an independent private document-indexing (embedding) server.
- Model Setup: Automatic `/models` discovery on save/edit, with manual model ID entry and connectivity verification.

## Supported Document Formats (12 Formats, 25 MB Max)
- `.pdf`, `.docx`, `.xlsx`, `.pptx`, `.txt`, `.md`, `.markdown`, `.csv`, `.json`, `.yml`, `.yaml`, `.log`
- Reading Modes: `Speed` (fast digital text extraction) and `Quality` (multi-column layouts, tables, Excel sheets, PowerPoint slides, optional scanned PDF OCR).
- Access Control: Department folders with `all_members` or `admins_only` visibility and `Strict Grounding` scope filtering.

## Custom Deployment & Inquiries
- Founder Walkthroughs: https://keystone.asynx.in/contact
- Direct Email: info@asynx.in
- Inbound Response SLA: 4 business hours
