# P16–P17 Implementation Report

**Phases Covered:**
- **P16 — Insights, Blog & Content Marketing**
- **P17 — Contact, Get a Quote, Consultation & Assessment Lead System**

**Status:** `CODE COMPLETE — LIVE BUILD & SEEDING BLOCKED IN SANDBOX (AWAITING LOCAL VERIFICATION & ACCEPTANCE)`

## Key Deliverables

- **P16 (`cms/src/api/category/`, `tag/`, `author/`, `article/`, `cms/src/bootstrap/seed-p16.ts`, `apps/web/lib/strapi/articles.ts`, `apps/web/components/insights/`):**
  - Added Strapi 5 collections for `Category`, `Tag`, institutional `Author`, and `Article` (with `/insights/<slug>` normalized `fullPath` lifecycle enforcement and read-only `Public` permissions).
  - Implemented bootstrap seed logic for `/insights` overview, 4 categories, 6 tags, 2 institutional editorial bylines (zero fabricated personal team claims), and 5 cross-linked engineering articles (`cms/seed-assets/insights/` awaits binary asset copy and Strapi startup upload).
  - Implemented SSR/URL-driven search (`?q=`), category filtering, tag filtering, pagination (`InsightsCatalog`), safe rich-text rendering (`ArticleDetailView`), Dynamic Zone support, sitemap integration, and cache revalidation tags.
- **P17 (`cms/src/api/form-definition/`, `lead/`, `cms/src/bootstrap/seed-p17.ts`, `apps/web/app/api/leads/route.ts`, `apps/web/lib/validation/leads.ts`, `apps/web/lib/notifications/lead-mailer.ts`, `apps/web/components/forms/LeadCaptureForm.tsx`):**
  - Added CMS-editable `FormDefinition` (read-only public) and strictly private CRM-ready `Lead` collection (`api::lead.lead` with ZERO `Public` permissions enforced in bootstrap).
  - Implemented bootstrap seed logic for 4 CMS-configured form definitions (`contact`, `quote`, `consultation`, `assessment`) and all 4 conversion pages (`/contact`, `/contact/get-quote`, `/contact/book-consultation`, `/contact/request-assessment`).
  - Built authenticated `POST /api/leads` handler (`GET` unexported / returns `405`) with schema/CMS-config validation, HTML sanitization, safe query-prefill allowlisting, honeypot & dwell-time spam guards, sliding-window IP rate limiting (`429`), UTM/referrer capture, server notification dispatcher, and confirmation reference codes (`NV-YYYYMMDD-XXXXXX`).

## Verification & Environment Blockers

- **Passed in sandbox (`--incremental false` where TS writes `.tsbuildinfo`):**
  - `npx --prefix cms tsc -p cms/tsconfig.json --noEmit --incremental false` (exit `0`)
  - `npx --prefix apps/web tsc -p apps/web/tsconfig.json --noEmit --incremental false` (exit `0`)
  - `npm --prefix apps/web run lint` (exit `0`)
  - `npm --prefix apps/web run test` (`12` test files, `45` tests passed via `vitest run`)
- **Blocked in sandbox (must be run locally outside sandbox before acceptance):**
  - Copying the 3 converted PNG files from session `scratch/` into `cms/seed-assets/insights/` and `cms/seed-assets/contact/` (`PermissionDenied` / `UnauthorizedAccessException` writing to OneDrive via shell commands).
  - `npm --prefix cms run strapi ts:generate-types`, `npm run cms:build`, `npm --prefix apps/web run build`, Docker PostgreSQL startup (`//./pipe/docker_engine: Access is denied`), live Strapi bootstrap seeding, and unauthenticated `403` / authenticated `POST /api/leads` end-to-end verification.
