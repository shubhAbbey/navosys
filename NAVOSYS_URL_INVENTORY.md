# NAVOSYS — Complete Existing URL & Route Inventory

**Audit Date:** 2026-11-30  
**Target Domain:** `https://navosys.in`  
**Audit Scope:** Complete static codebase inspection (`apps/web`, `cms/src`, `cms/config`) without modifying source files, database records, CMS content, or environment variables.  
**Router Architecture:** Next.js App Router (`apps/web/app`) with a single universal optional catch-all page resolver (`apps/web/app/[[...slug]]/page.tsx`) backed by Strapi 5 CMS collections (`pages`, `services`, `industries`, `case-studies`, `articles`, `redirects`). No Pages Router (`pages/`) and no `middleware.ts` exist.

---

## 1. Executive Summary & Totals

| Metric | Count | Notes |
|---|---:|---|
| **Total Unique Internal Routes (Implemented + Seeded + Redirects)** | **67** | `4` static metadata routes + `6` API routes + `56` seeded CMS page/collection routes + `1` seeded CMS redirect *(excludes `/faq` unimplemented nav link and `21` static media asset files in `public/`)* |
| **Static Routes (Next.js App Router metadata/icon routes)** | **4** | `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/icon.svg` *(0 static HTML `page.tsx` routes; all HTML pages route via `[[...slug]]/page.tsx`)* |
| **Dynamic Route Patterns** | **6** | Logical dynamic routes resolved inside `apps/web/app/[[...slug]]/page.tsx`: `/`, `[[...slug]]`, `/services/[slug]`, `/industries/[slug]`, `/case-studies/[slug]`, `/insights/[slug]` |
| **API Routes (Next.js Route Handlers)** | **6** | `/api/health`, `/api/leads`, `/api/leads/otp/send`, `/api/leads/unverified`, `/api/preview`, `/api/revalidate` |
| **CMS-Driven Seeded Routes** | **56** | `20` Pages (`17` published & indexable, `2` published & `noindex`, `1` draft) + `22` Services + `6` Industries + `3` Case Studies + `5` Insights Articles |
| **Redirects (CMS-managed)** | **1** | `/p05-old-path` -> `/p05-test/nested-page` (`permanent: true`, active) |
| **Linked but Unimplemented Routes** | **1** | `/faq` (linked in Footer Navigation `seed-p04.ts`, no CMS page seeded) *(plus `/legal` prefix in suppression config without standalone page)* |
| **Static Public Asset URLs (`/brand/*`, `/images/services/*`)** | **21** | `5` SVGs under `/brand/` + `16` raster assets under `/images/services/` |
| **External URLs & Protocol References** | **13** | Contact `mailto:`, CSP/allowed embed origins, Google Fonts, Schema.org, SVG namespace, and local/dev URLs |

> **Important Runtime Caveat:** Dynamic CMS entries listed below come from verified Strapi bootstrap seeds (`cms/src/bootstrap/seed-p04.ts`–`seed-p18.ts`). Any extra custom pages, redirects, or social links manually added or unpublished in live OCI Strapi Admin (`https://cms.navosys.in/admin`) exist in Neon PostgreSQL at runtime and cannot be observed solely from static repository inspection without querying the live database/admin API.

---

## 2. Route Type Classification

### A. Static & Metadata Routes (Next.js App Router)
No standalone `app/<name>/page.tsx` files exist; Next.js serves 4 static/metadata endpoints:
- `/robots.txt` (`GET`) — `apps/web/app/robots.ts`
- `/sitemap.xml` (`GET`, `force-dynamic`) — `apps/web/app/sitemap.ts`
- `/manifest.webmanifest` (`GET`) — `apps/web/app/manifest.ts`
- `/icon.svg` (`GET`) — `apps/web/app/icon.svg`

### B. Dynamic Route Patterns (`apps/web/app/[[...slug]]/page.tsx`)
All HTML page routes resolve through `apps/web/app/[[...slug]]/page.tsx` (`export const dynamic = "force-dynamic"`):
1. `/` — Root homepage (`pageType: "home"` via Strapi `pages` filter `fullPath = "/"`), with offline fallback card when Strapi is unreachable (`apps/web/app/[[...slug]]/page.tsx:350-386`).
2. `/[...slug]` (General CMS Pages) — Resolved by `getPublishedPageByPath(normalizedPath)` querying `/api/pages?filters[fullPath][$eq]=...`. Supports single- and multi-segment paths (e.g. `/about`, `/contact/get-quote`, `/p05-test/nested-page`).
3. `/services/[slug]` — Prefix-matched (`normalizedPath.startsWith("/services/")`) via `getPublishedServiceByPath`. Populated with **22 published services**.
4. `/industries/[slug]` — Prefix-matched (`normalizedPath.startsWith("/industries/")`) via `getPublishedIndustryByPath`. Populated with **6 published industries**.
5. `/case-studies/[slug]` — Prefix-matched (`normalizedPath.startsWith("/case-studies/")`) via `getPublishedCaseStudyByPath`. Populated with **3 published conceptual case studies**.
6. `/insights/[slug]` — Prefix-matched (`normalizedPath.startsWith("/insights/")`) via `getPublishedArticleByPath`. Populated with **5 published articles**.

*(Fallback 404 UI is handled by `apps/web/app/not-found.tsx` whenever no redirect or published CMS entry matches.)*

### C. CMS-Driven Architecture
Every CMS route is backed by a Strapi 5 content type with `draftAndPublish: true` and normalized `fullPath` lifecycle hooks (`cms/src/api/*/content-types/*/lifecycles.ts`):
- `api::page.page` -> arbitrary `fullPath` (`home`, `standard`, `landing`, `services_overview`, `industries_overview`, `case_studies_overview`, `insights_overview`, `contact`, `legal`, `careers`)
- `api::service.service` -> `/services/<slug>`
- `api::industry.industry` -> `/industries/<slug>`
- `api::case-study.case-study` -> `/case-studies/<slug>`
- `api::article.article` -> `/insights/<slug>`
- `api::redirect.redirect` -> `sourcePath` -> `destinationPath`

---

## 3. Complete URL Inventory

| # | URL / Route | Full URL | Route Type | Page/Feature | Source File | Status |
|---:|---|---|---|---|---|---|
| 1 | `/` | `https://navosys.in/` | CMS Page (`home`) | Homepage (Hero, Pillars, Tabs, Process, Conversion CTA) | `cms/src/bootstrap/seed-p07.ts`, `apps/web/app/[[...slug]]/page.tsx` | Published, Indexable, Nav/Logo-linked |
| 2 | `/robots.txt` | `https://navosys.in/robots.txt` | Static (Metadata) | Crawler directives (`Allow: /`, Disallow `/api/`, `/p05-test`, `/p06-section-builder-test`) | `apps/web/app/robots.ts` | Implemented & Live |
| 3 | `/sitemap.xml` | `https://navosys.in/sitemap.xml` | Static (Dynamic XML) | Dynamic XML sitemap across indexable Pages, Services, Industries, Case Studies, Articles | `apps/web/app/sitemap.ts` | Implemented & Live |
| 4 | `/manifest.webmanifest` | `https://navosys.in/manifest.webmanifest` | Static (Metadata) | Web App Manifest (Mist Blue theme, SVG icons) | `apps/web/app/manifest.ts` | Implemented & Live |
| 5 | `/icon.svg` | `https://navosys.in/icon.svg` | Static (Metadata) | App Router favicon (`1000x1000` rounded-square `N` badge) | `apps/web/app/icon.svg` | Implemented & Live |
| 6 | `/services` | `https://navosys.in/services` | CMS Page (`services_overview`) | Services Overview + Interactive Pillar Catalog | `cms/src/bootstrap/seed-p08.ts`, `apps/web/app/[[...slug]]/page.tsx` | Published, Indexable, Header & Footer Nav |
| 7 | `/services/[slug]` | Route pattern | Dynamic (Prefix `/services/`) | Service Detail Template | `apps/web/app/[[...slug]]/page.tsx`, `apps/web/components/services/ServiceDetailView.tsx` | Implemented & Populated (`22` items) |
| 8 | `/services/cloud-and-it` | `https://navosys.in/services/cloud-and-it` | CMS Service (Pillar) | Cloud & IT Solutions Pillar Page | `cms/src/bootstrap/seed-p09.ts` | Published, Indexable, Header & Footer Nav |
| 9 | `/services/cloud-migration` | `https://navosys.in/services/cloud-migration` | CMS Service | Cloud Migration | `cms/src/bootstrap/seed-p09.ts` | Published, Indexable, Pillar & Card-linked |
| 10 | `/services/hybrid-cloud` | `https://navosys.in/services/hybrid-cloud` | CMS Service | Hybrid Cloud | `cms/src/bootstrap/seed-p09.ts` | Published, Indexable, Pillar-linked |
| 11 | `/services/managed-it` | `https://navosys.in/services/managed-it` | CMS Service | Managed IT | `cms/src/bootstrap/seed-p09.ts` | Published, Indexable, Pillar-linked |
| 12 | `/services/infrastructure-and-devops` | `https://navosys.in/services/infrastructure-and-devops` | CMS Service | Infrastructure & DevOps | `cms/src/bootstrap/seed-p09.ts` | Published, Indexable, Pillar & Homepage-linked |
| 13 | `/services/it-modernization` | `https://navosys.in/services/it-modernization` | CMS Service | IT Modernization | `cms/src/bootstrap/seed-p09.ts` | Published, Indexable, Pillar-linked |
| 14 | `/services/cloud-readiness-assessment` | `https://navosys.in/services/cloud-readiness-assessment` | CMS Service | Cloud & Architecture Readiness Assessment | `cms/src/bootstrap/seed-p08.ts` | Published, Indexable, Featured Catalog |
| 15 | `/services/ai-and-automation` | `https://navosys.in/services/ai-and-automation` | CMS Service (Pillar) | AI & Intelligent Automation Pillar Page | `cms/src/bootstrap/seed-p10.ts` | Published, Indexable, Header & Footer Nav |
| 16 | `/services/ai-agents` | `https://navosys.in/services/ai-agents` | CMS Service | AI Agents | `cms/src/bootstrap/seed-p10.ts` | Published, Indexable, Pillar-linked |
| 17 | `/services/business-process-automation` | `https://navosys.in/services/business-process-automation` | CMS Service | Business Process Automation | `cms/src/bootstrap/seed-p10.ts` | Published, Indexable, Pillar-linked |
| 18 | `/services/ai-integration` | `https://navosys.in/services/ai-integration` | CMS Service | AI Integration | `cms/src/bootstrap/seed-p10.ts` | Published, Indexable, Pillar & Homepage-linked |
| 19 | `/services/software-engineering` | `https://navosys.in/services/software-engineering` | CMS Service (Pillar) | Software Engineering Pillar Page | `cms/src/bootstrap/seed-p11.ts` | Published, Indexable, Header & Footer Nav |
| 20 | `/services/web-development` | `https://navosys.in/services/web-development` | CMS Service | Web Development | `cms/src/bootstrap/seed-p11.ts` | Published, Indexable, Pillar-linked |
| 21 | `/services/mobile-app-development` | `https://navosys.in/services/mobile-app-development` | CMS Service | Mobile App Development | `cms/src/bootstrap/seed-p11.ts` | Published, Indexable, Pillar-linked |
| 22 | `/services/enterprise-applications` | `https://navosys.in/services/enterprise-applications` | CMS Service | Enterprise Applications | `cms/src/bootstrap/seed-p11.ts` | Published, Indexable, Pillar & Homepage-linked |
| 23 | `/services/software-maintenance-and-support` | `https://navosys.in/services/software-maintenance-and-support` | CMS Service | Software Maintenance & Support | `cms/src/bootstrap/seed-p11.ts` | Published, Indexable, Pillar-linked |
| 24 | `/services/application-modernization` | `https://navosys.in/services/application-modernization` | CMS Service | Application Modernization | `cms/src/bootstrap/seed-p11.ts` | Published, Indexable, Pillar & Insight-linked |
| 25 | `/services/technical-advisory` | `https://navosys.in/services/technical-advisory` | CMS Service | Technical Advisory & Solution Architecture | `cms/src/bootstrap/seed-p08.ts` | Published, Indexable, Catalog-linked |
| 26 | `/services/data-and-analytics` | `https://navosys.in/services/data-and-analytics` | CMS Service (Pillar) | Data & Analytics Pillar Page | `cms/src/bootstrap/seed-p12.ts` | Published, Indexable, Header & Footer Nav |
| 27 | `/services/data-engineering` | `https://navosys.in/services/data-engineering` | CMS Service | Data Engineering | `cms/src/bootstrap/seed-p12.ts` | Published, Indexable, Pillar-linked |
| 28 | `/services/business-intelligence` | `https://navosys.in/services/business-intelligence` | CMS Service | Business Intelligence | `cms/src/bootstrap/seed-p12.ts` | Published, Indexable, Pillar & Insight-linked |
| 29 | `/services/data-visualization` | `https://navosys.in/services/data-visualization` | CMS Service | Data Visualization | `cms/src/bootstrap/seed-p12.ts` | Published, Indexable, Pillar-linked |
| 30 | `/industries` | `https://navosys.in/industries` | CMS Page (`industries_overview`) | Industries Overview + Blueprint Catalog | `cms/src/bootstrap/seed-p14.ts` | Published, Indexable, Header & Footer Nav |
| 31 | `/industries/[slug]` | Route pattern | Dynamic (Prefix `/industries/`) | Industry Detail Template | `apps/web/app/[[...slug]]/page.tsx`, `apps/web/components/industries/IndustryDetailView.tsx` | Implemented & Populated (`6` items) |
| 32 | `/industries/financial-services` | `https://navosys.in/industries/financial-services` | CMS Industry | Financial Services Blueprint | `cms/src/bootstrap/seed-p14.ts` | Published, Indexable, Homepage & Catalog-linked |
| 33 | `/industries/healthcare` | `https://navosys.in/industries/healthcare` | CMS Industry | Healthcare Blueprint | `cms/src/bootstrap/seed-p14.ts` | Published, Indexable, Homepage & Catalog-linked |
| 34 | `/industries/retail-and-ecommerce` | `https://navosys.in/industries/retail-and-ecommerce` | CMS Industry | Retail & eCommerce Blueprint | `cms/src/bootstrap/seed-p14.ts` | Published, Indexable, Homepage & Catalog-linked |
| 35 | `/industries/logistics-and-supply-chain` | `https://navosys.in/industries/logistics-and-supply-chain` | CMS Industry | Logistics & Supply Chain Blueprint | `cms/src/bootstrap/seed-p14.ts` | Published, Indexable, Homepage & Catalog-linked |
| 36 | `/industries/manufacturing` | `https://navosys.in/industries/manufacturing` | CMS Industry | Manufacturing Blueprint | `cms/src/bootstrap/seed-p14.ts` | Published, Indexable, Homepage & Catalog-linked |
| 37 | `/industries/professional-services` | `https://navosys.in/industries/professional-services` | CMS Industry | Professional Services Blueprint | `cms/src/bootstrap/seed-p14.ts` | Published, Indexable, Homepage & Catalog-linked |
| 38 | `/case-studies` | `https://navosys.in/case-studies` | CMS Page (`case_studies_overview`) | Case Studies Overview + Category Filter | `cms/src/bootstrap/seed-p15.ts` | Published, Indexable, Header & Footer Nav |
| 39 | `/case-studies/[slug]` | Route pattern | Dynamic (Prefix `/case-studies/`) | Case Study Detail Template | `apps/web/app/[[...slug]]/page.tsx`, `apps/web/components/case-studies/CaseStudyDetailView.tsx` | Implemented & Populated (`3` items) |
| 40 | `/case-studies/multi-region-cloud-migration-blueprint` | `https://navosys.in/case-studies/multi-region-cloud-migration-blueprint` | CMS Case Study | Cloud Migration & IaC Cutover Blueprint (Conceptual) | `cms/src/bootstrap/seed-p15.ts` | Published, Indexable, Catalog-linked |
| 41 | `/case-studies/governed-document-triage-automation` | `https://navosys.in/case-studies/governed-document-triage-automation` | CMS Case Study | Human-Supervised AI Document Triage Workflow (Conceptual) | `cms/src/bootstrap/seed-p15.ts` | Published, Indexable, Catalog-linked |
| 42 | `/case-studies/unified-operations-platform-and-bi` | `https://navosys.in/case-studies/unified-operations-platform-and-bi` | CMS Case Study | Modernized Order Platform & Operational BI Pipeline (Conceptual) | `cms/src/bootstrap/seed-p15.ts` | Published, Indexable, Catalog-linked |
| 43 | `/insights` | `https://navosys.in/insights` | CMS Page (`insights_overview`) | Engineering Insights Catalog (supports `?q=`, `?category=`, `?tag=`, `?page=`) | `cms/src/bootstrap/seed-p16.ts`, `apps/web/components/insights/InsightsCatalog.tsx` | Published, Indexable, Header & Footer Nav |
| 44 | `/insights/[slug]` | Route pattern | Dynamic (Prefix `/insights/`) | Article Detail Template | `apps/web/app/[[...slug]]/page.tsx`, `apps/web/components/insights/ArticleDetailView.tsx` | Implemented & Populated (`5` items) |
| 45 | `/insights/phased-cloud-migration-checklists` | `https://navosys.in/insights/phased-cloud-migration-checklists` | CMS Article | Structuring Cloud Migrations in Bounded, Rehearsed Waves | `cms/src/bootstrap/seed-p16.ts` | Published, Indexable, Catalog-linked |
| 46 | `/insights/deterministic-automation-vs-ai-agents` | `https://navosys.in/insights/deterministic-automation-vs-ai-agents` | CMS Article | When to Choose Deterministic Workflows Over Autonomous AI Agents | `cms/src/bootstrap/seed-p16.ts` | Published, Indexable, Catalog-linked |
| 47 | `/insights/incremental-application-modernization-strangler` | `https://navosys.in/insights/incremental-application-modernization-strangler` | CMS Article | Modernizing Legacy Applications Incrementally With Strangler Boundaries | `cms/src/bootstrap/seed-p16.ts` | Published, Indexable, Catalog-linked |
| 48 | `/insights/single-source-kpi-governance-postgresql` | `https://navosys.in/insights/single-source-kpi-governance-postgresql` | CMS Article | Eliminating Metric Drift Before Building Executive BI Dashboards | `cms/src/bootstrap/seed-p16.ts` | Published, Indexable, Catalog-linked |
| 49 | `/insights/security-first-architecture-mid-market` | `https://navosys.in/insights/security-first-architecture-mid-market` | CMS Article | Security Baselines Every Growing Platform Needs Before Scale | `cms/src/bootstrap/seed-p16.ts` | Published, Indexable, Catalog-linked |
| 50 | `/about` | `https://navosys.in/about` | CMS Page (`standard`) | About NAVOSYS | `cms/src/bootstrap/seed-p13.ts` | Published, Indexable, Header & Footer Nav |
| 51 | `/approach` | `https://navosys.in/approach` | CMS Page (`standard`) | Our Engineering Approach (6-Stage Lifecycle) | `cms/src/bootstrap/seed-p13.ts` | Published, Indexable, Header & Footer Nav |
| 52 | `/contact` | `https://navosys.in/contact` | CMS Page (`contact`) | General Inquiry & Direct Contact Hub | `cms/src/bootstrap/seed-p17.ts` | Published, Indexable, Header Nav & 404 |
| 53 | `/contact/get-quote` | `https://navosys.in/contact/get-quote` | CMS Page (`contact`) | Project Quote Lead Form (supports `?service=`, `?industry=`, `?caseStudy=`, `utm_*`) | `cms/src/bootstrap/seed-p17.ts` | Published, Indexable, Header/Footer/Sticky CTA |
| 54 | `/contact/book-consultation` | `https://navosys.in/contact/book-consultation` | CMS Page (`contact`) | Technical Consultation Lead Form (supports `?service=`, `?industry=`, `utm_*`) | `cms/src/bootstrap/seed-p17.ts` | Published, Indexable, Header/Footer/Sticky CTA |
| 55 | `/contact/request-assessment` | `https://navosys.in/contact/request-assessment` | CMS Page (`contact`) | Technical Assessment Lead Form (supports `?assessment=`, `?service=`, `utm_*`) | `cms/src/bootstrap/seed-p17.ts` | Published, Indexable, In-page & Contact Hub CTA |
| 56 | `/privacy` | `https://navosys.in/privacy` | CMS Page (`legal`) | Privacy Policy | `cms/src/bootstrap/seed-p18.ts` | Published, Indexable, Footer Legal Link |
| 57 | `/terms` | `https://navosys.in/terms` | CMS Page (`legal`) | Terms of Service | `cms/src/bootstrap/seed-p18.ts` | Published, Indexable, Footer Legal Link |
| 58 | `/cookie-policy` | `https://navosys.in/cookie-policy` | CMS Page (`legal`) | Cookie Policy | `cms/src/bootstrap/seed-p18.ts` | Published, Indexable, Footer Legal Link |
| 59 | `/careers` | `https://navosys.in/careers` | CMS Page (`careers`) | Careers at NAVOSYS | `cms/src/bootstrap/seed-p18.ts` | Published, Indexable, **Not linked in nav/footer** |
| 60 | `/p05-test` | `https://navosys.in/p05-test` | CMS Page (`standard`) | P05 Routing Verification Parent Fixture | `cms/src/bootstrap/seed-p05.ts` | Published, Indexable in Strapi, **Disallowed in `robots.ts`**, Unlinked |
| 61 | `/p05-test/nested-page` | `https://navosys.in/p05-test/nested-page` | CMS Page (`standard`) | P05 Nested Verification Fixture | `cms/src/bootstrap/seed-p05.ts` | Published, Indexable, Redirect Target Only |
| 62 | `/p05-test/noindex-page` | `https://navosys.in/p05-test/noindex-page` | CMS Page (`standard`) | P05 Noindex Verification Fixture | `cms/src/bootstrap/seed-p05.ts` | Published, **`noindex` (Excluded from Sitemap)**, Unlinked |
| 63 | `/p05-test/draft-only` | `https://navosys.in/p05-test/draft-only` | CMS Page (`standard`) | P05 Draft Preview Verification Fixture | `cms/src/bootstrap/seed-p05.ts` | **Draft Only** (404 publicly; accessible only via `/api/preview`) |
| 64 | `/p06-section-builder-test` | `https://navosys.in/p06-section-builder-test` | CMS Page (`standard`) | P06 Dynamic Zone Verification Fixture | `cms/src/bootstrap/seed-p06.ts` | Published, **`noindex` + `robots.ts` Disallowed**, Unlinked |
| 65 | `/p05-old-path` | `https://navosys.in/p05-old-path` | CMS Redirect | Permanent redirect -> `/p05-test/nested-page` | `cms/src/bootstrap/seed-p05.ts` | Active (`308` permanentRedirect), Unlinked |
| 66 | `/api/health` | `https://navosys.in/api/health` | API (`GET`) | Liveness/Readiness probe (`?strict=true`) | `apps/web/app/api/health/route.ts` | Public API Route |
| 67 | `/api/leads` | `https://navosys.in/api/leads` | API (`POST`) | Verified/validated lead intake + Strapi persistence + SMTP/webhook | `apps/web/app/api/leads/route.ts` | Public API Route (Rate-limited) |
| 68 | `/api/leads/otp/send` | `https://navosys.in/api/leads/otp/send` | API (`POST`) | 6-digit OTP challenge issuer (SMTP / SMS webhook) | `apps/web/app/api/leads/otp/send/route.ts` | Public API Route (Rate-limited) |
| 69 | `/api/leads/unverified` | `https://navosys.in/api/leads/unverified` | API (`POST`) | 60s timeout / pagehide unverified lead capture | `apps/web/app/api/leads/unverified/route.ts` | Public API Route (Rate-limited) |
| 70 | `/api/preview` | `https://navosys.in/api/preview` | API (`GET`) | Enable Next.js Draft Mode (`?secret=&path=`) or exit (`?exit=true`) | `apps/web/app/api/preview/route.ts` | Secret-Authenticated API (`?exit=true` open) |
| 71 | `/api/revalidate` | `https://navosys.in/api/revalidate` | API (`POST`) | On-demand ISR tag/path cache invalidation (`x-revalidate-secret` / Bearer) | `apps/web/app/api/revalidate/route.ts` | Secret-Authenticated API |
| 72 | `/[[...slug]]` | Route pattern | Dynamic Catch-All | Universal CMS & Collection Router + Root Fallback | `apps/web/app/[[...slug]]/page.tsx` | Implemented |
| — | `/faq` | `https://navosys.in/faq` | **Broken Nav Reference** | Linked in Footer ("Resources & Contact -> FAQ") | `cms/src/bootstrap/seed-p04.ts:523` | **Not seeded / No page exists (404)** |

*(Table includes the 67 unique concrete routes/redirects + 5 dynamic route patterns/catch-all patterns + 1 broken nav reference `/faq` = 73 rows for complete visibility.)*

---

## 4. Navigation, CTA & Internal Link Inventory

### A. Header Navigation (`key: "header"`, `cms/src/bootstrap/seed-p04.ts`)
- Brand Logo Home Link: `/`
- Top-Level Items:
  - `Services` -> `/services`
    - Dropdown: `Cloud & IT Solutions` -> `/services/cloud-and-it`
    - Dropdown: `AI & Intelligent Automation` -> `/services/ai-and-automation`
    - Dropdown: `Software Engineering` -> `/services/software-engineering`
    - Dropdown: `Data & Analytics` -> `/services/data-and-analytics`
  - `Industries` -> `/industries`
  - `Case Studies` -> `/case-studies`
  - `Insights` -> `/insights`
  - `About` -> `/about`
    - Dropdown: `About NAVOSYS` -> `/about` *(duplicate of parent URL)*
    - Dropdown: `Our Approach` -> `/approach`
  - `Contact` -> `/contact`
- Header & Sticky Bar Action CTAs (`global-setting`, `seed-p04.ts` & `global.ts` fallback):
  - Primary CTA (`Get a Quote`): `/contact/get-quote`
  - Secondary CTA (`Book a Consultation`): `/contact/book-consultation`

### B. Footer Navigation (`key: "footer"`, `cms/src/bootstrap/seed-p04.ts`)
- **Column 1 — Services:** `/services`, `/services/cloud-and-it`, `/services/ai-and-automation`, `/services/software-engineering`, `/services/data-and-analytics`
- **Column 2 — Company:** `/about`, `/approach`, `/industries`, `/case-studies`
- **Column 3 — Resources & Contact:** `/insights`, `/faq` *(missing target)*, `/contact/get-quote`, `/contact/book-consultation`
- **Footer Social / Direct Contact:** `mailto:hello@navosys.in`
- **Footer Legal Bar:** `/privacy`, `/terms`, `/cookie-policy` *(code fallback in `apps/web/lib/strapi/global.ts:121-134` includes `/privacy` and `/terms`, omitting `/cookie-policy` when Strapi is offline)*

### C. Query-Parameterized & Card/Detail Conversion Links
- **Hero, Section & Service/Industry/Case Study Prefilled CTAs:**
  - `/contact/get-quote?service=<slug>` (22 service variants across `seed-p08`..`seed-p12`, plus dynamic fallback in `ServiceDetailView.tsx`)
  - `/contact/get-quote?industry=<slug>` (6 industry variants in `seed-p14`, plus dynamic fallback in `IndustryDetailView.tsx`)
  - `/contact/get-quote?caseStudy=<slug>` (3 conceptual case-study variants in `seed-p15`, plus `CaseStudyDetailView.tsx`)
  - `/contact/book-consultation?service=<slug>` (22 service variants) and `?industry=<slug>` (6 industry variants)
  - `/contact/request-assessment?assessment=cloud-readiness`, `?assessment=modernization`, `?assessment=security-readiness` (plus 3 additional select options in `seed-p17.ts`: `hybrid-cloud`, `ai-readiness`, `data-readiness`)
- **Insights Filter & Pagination URLs (`InsightsCatalog.tsx`):**
  - `/insights?q=<search>&category=<slug>&tag=<slug>&page=<n>`
  - Seeded categories: `cloud-and-infrastructure`, `ai-and-automation`, `software-architecture`, `data-platforms`
  - Seeded tags: `cloud-migration`, `devops`, `ai-governance`, `modernization`, `data-engineering`, `security`
- **404 Page (`apps/web/app/not-found.tsx`):** `/`, `/services`, `/contact`
- **Lead Confirmation (`LeadCaptureForm.tsx`):** `/services`, `/insights`

### D. Static Public Assets (`apps/web/public/`)
- **Brand Marks (`/brand/`):** `navosys-favicon.svg`, `navosys-mark.svg`, `navosys-mark-dark.svg`, `navosys-master-logo.svg`, `navosys-master-logo-dark.svg`
- **Service Visuals (`/images/services/`):** 8 `.png` assets (`navosys-cloud-architecture.png`, `navosys-devops-operations.png`, `navosys-ai-automation-architecture.png`, `navosys-workflow-orchestration.png`, `navosys-software-engineering.png`, `navosys-application-modernization.png`, `navosys-data-engineering.png`, `navosys-bi-visualization.png`) + 8 `.jpg` assets (`navosys-cloud-readiness-audit.jpg`, `navosys-hybrid-network-topology.jpg`, `navosys-ai-agents-orchestration.jpg`, `navosys-ai-rag-knowledge.jpg`, `navosys-web-mobile-platforms.jpg`, `navosys-enterprise-api-platform.jpg`, `navosys-data-lakehouse-flow.jpg`, `navosys-executive-analytics-ui.jpg`)

---

## 5. API Route Inventory

### A. Next.js Frontend API Routes (`https://navosys.in/api/*`)

| Method | Route | Purpose | Auth / Access | Source File |
|---|---|---|---|---|
| `GET` | `/api/health` | Health/readiness probe (`?strict=true` verifies Strapi) | Public | `apps/web/app/api/health/route.ts` |
| `POST` | `/api/leads` | Verified lead intake, honeypot/timing check, OTP check, Strapi write/upgrade, email | Public (Rate-limited) | `apps/web/app/api/leads/route.ts` |
| `POST` | `/api/leads/otp/send` | Issues 6-digit HMAC OTP via SMTP/SMS webhook | Public (Rate-limited: 6 / 10 min / IP) | `apps/web/app/api/leads/otp/send/route.ts` |
| `POST` | `/api/leads/unverified` | Captures partial inquiry after 60s or `pagehide` before OTP | Public (Rate-limited: 6 / 10 min / IP) | `apps/web/app/api/leads/unverified/route.ts` |
| `GET` | `/api/preview` | Enables Next.js Draft Mode (`?secret=&path=`) or exits (`?exit=true`) | `STRAPI_PREVIEW_SECRET` required to enable; exit public | `apps/web/app/api/preview/route.ts` |
| `POST` | `/api/revalidate` | Revalidates cached Strapi tags/paths (`tags`, `paths`) | `STRAPI_REVALIDATE_SECRET` required (`x-revalidate-secret` or Bearer) | `apps/web/app/api/revalidate/route.ts` |

### B. Strapi CMS Backend Endpoints (`cms/src/api/*`, hosted at `STRAPI_URL` e.g. `https://cms.navosys.in`)
Strapi core routers provide: `/admin`, `/_health`, and REST endpoints `/api/global-setting`, `/api/navigation-menus`, `/api/pages`, `/api/redirects`, `/api/services`, `/api/industries`, `/api/case-studies`, `/api/articles`, `/api/categories`, `/api/tags`, `/api/authors`, `/api/form-definitions` (public read permissions seeded), plus `/api/leads` (restricted, authenticated via server `STRAPI_API_TOKEN` only).

---

## 6. Redirect Inventory

| Source URL | Destination URL | Type | Active | Configuration Source |
|---|---|---|---|---|
| `/p05-old-path` | `/p05-test/nested-page` | `308` Permanent (`permanentRedirect`) | Yes | `cms/src/bootstrap/seed-p05.ts:241-247` (`api::redirect.redirect`), resolved in `apps/web/app/[[...slug]]/page.tsx:221-230` |

*(No static redirects are defined in `apps/web/next.config.ts`, and no `middleware.ts` exists. `/api/preview` also issues a temporary redirect to the preview target path.)*

---

## 7. Sitemap, Robots & SEO Configuration

- **Robots (`apps/web/app/robots.ts`):**
  - `Allow: /`
  - `Disallow: ["/api/", "/p05-test", "/p06-section-builder-test"]`
  - `Sitemap: ${baseUrl}/sitemap.xml`
- **Sitemap (`apps/web/app/sitemap.ts`):**
  - Dynamically combines all indexable (`isIndexable && !seo?.noIndex`) published entries from `pages`, `services`, `industries`, `caseStudies`, and `articles` (`53` seeded indexable URLs total: `17` pages + `22` services + `6` industries + `3` case studies + `5` articles).
  - Deduplicates against already-seen URLs.
- **Canonicals & Metadata (`apps/web/lib/seo/metadata.ts`):**
  - Every page/collection emits `alternates.canonical` via `NEXT_PUBLIC_SITE_URL || global.siteUrl || "http://localhost:3000"`.
  - Structured data (`JSON-LD`) includes `@graph` with `WebPage`/`ContactPage`, `BreadcrumbList`, `WebSite`, and `Organization` (referencing `/brand/navosys-master-logo.svg`).
  - `noIndex` routes: `/p05-test/noindex-page`, `/p06-section-builder-test`, and draft `/p05-test/draft-only`.

---

## 8. External URLs Inventory

| Category | URL / Pattern | Usage & Source |
|---|---|---|
| Email (`mailto:`) | `mailto:hello@navosys.in` (and dynamic `mailto:${global.contactEmail}`) | Global settings social/contact link & Footer/Contact links (`seed-p04.ts:279`, `Footer.tsx:93`, `LeadCaptureForm.tsx:811`) |
| Google Fonts | `https://fonts.googleapis.com` (`Inter`, `Manrope`) & `https://fonts.gstatic.com` | Imported in `apps/web/styles/globals.css:1`; allowlisted in CSP (`apps/web/lib/security/headers.ts:64-65`) |
| Video Embed Allowlist | `https://www.youtube.com`, `https://youtube.com`, `https://www.youtube-nocookie.com`, `https://player.vimeo.com` | Allowed `VideoSection` iframe origins (`apps/web/lib/content/safe-rich-text.ts:87-92` & `headers.ts:63`) |
| Schema.org | `https://schema.org` | JSON-LD `@context` (`apps/web/lib/seo/metadata.ts:155`) |
| SVG Spec Namespace | `http://www.w3.org/2000/svg` | Inline SVG `xmlns` attributes (`HeroSections.tsx`, `Icons.tsx`, `section-utils.tsx`) |
| Canonical Site Fallback | `https://navosys.in` | Default fallback site origin for transactional email images (`apps/web/lib/notifications/lead-mailer.ts:84`) |
| Local Development Fallbacks | `http://localhost:3000`, `http://localhost:1337`, `http://127.0.0.1:1337` | Default local Next/Strapi origins & dev CSP media origins (`metadata.ts`, `client.ts`, `headers.ts`, `seed-p04.ts`) |

*(Note: No hardcoded social profile links like LinkedIn/X/GitHub, `tel:`, or WhatsApp links exist in the codebase.)*

---

## 9. Discrepancies, Unlinked Routes, Duplicates & Unverified Items

1. **Linked in Navigation but Missing / Unimplemented (`/faq`):**
   - Footer Column 3 ("Resources & Contact") in `cms/src/bootstrap/seed-p04.ts:523` links to `/faq`, but no page with `fullPath: "/faq"` is seeded in `cms/src/bootstrap/`. Unless added manually in Strapi Admin, visiting `/faq` hits `not-found.tsx` (`404`).
2. **`/legal` Conversion Suppression Prefix Without Landing Page:**
   - `apps/web/lib/conversion/cta-audit.ts:8` and `seed-p04.ts:116` configure `/legal` as an excluded path prefix, though legal pages live at `/privacy`, `/terms`, and `/cookie-policy` directly.
3. **Implemented & Published Routes Not Linked Anywhere in Navigation/CTAs:**
   - `/careers` (`seed-p18.ts`) — Published and included in `sitemap.xml`, but absent from Header, Footer, and page CTAs.
   - `/p05-test`, `/p05-test/nested-page`, `/p05-test/noindex-page`, `/p06-section-builder-test` — Verification fixtures from Phases 05–06; notably `/p05-test` and `/p05-test/nested-page` have `isIndexable: true` in `seed-p05.ts` (so they appear in `sitemap.xml`!), even though `/p05-test` is disallowed in `robots.ts` and omitted from navigation.
4. **Duplicate URL References Across Navigation / CTAs:**
   - `/about` appears both on the top-level `About` nav trigger and as its first dropdown child (`About NAVOSYS`).
   - `/services`, `/services/cloud-and-it`, `/services/ai-and-automation`, `/services/software-engineering`, `/services/data-and-analytics`, `/industries`, `/case-studies`, `/insights`, `/about`, `/approach`, `/contact/get-quote`, and `/contact/book-consultation` appear across multiple menus (Header/Mobile drawer, Footer, Sticky conversion bar, and in-page CTAs).
   - Fallback legal links in `apps/web/lib/strapi/global.ts:121-134` omit `/cookie-policy` (present in Strapi `seed-p04.ts:297`).
5. **Runtime Unverified CMS Content:**
   - Because Strapi runs on OCI + Neon PostgreSQL (`STRAPI_URL`), any additional CMS entries created, edited, unpublished, or redirected manually through Strapi Admin after initial bootstrap cannot be verified from static source inspection alone.
