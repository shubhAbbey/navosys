# NAVOSYS Analytics, UTM & Attribution Verification Report

This report records only commands and test suites executed and observed in this workspace after code changes were written.

## 1. Automated Verification Summary

| Check | Command | Scope | Result | Notes |
|---|---|---|---|---|
| CMS TypeScript | `npx --prefix cms tsc -p cms/tsconfig.json --noEmit --incremental false` | `cms/` TypeScript compilation | **Passed (`0`)** | Verified Strapi schema/bootstrap compatibility |
| Web TypeScript | `npx --prefix apps/web tsc -p apps/web/tsconfig.json --noEmit --incremental false` | Full `apps/web` TypeScript project | **Passed (`0`)** | Verified all strict types across analytics, auth, API routes, dashboard, and tests |
| ESLint (Libraries) | `npx --prefix apps/web eslint -c apps/web/eslint.config.mjs --no-cache ...` | `lib/analytics/*`, `lib/auth/*`, `lib/validation/leads.ts`, `lib/security/headers.ts` | **Passed (`0`)** | Zero errors or warnings |
| ESLint (UI, Routes & Tests) | `npx --prefix apps/web eslint -c apps/web/eslint.config.mjs --no-cache ...` | `components/analytics/*`, `components/admin/*`, `LeadCaptureForm.tsx`, API routes, `app/admin/*`, `tests/phase*`, `tests/p19-launch-audit.test.tsx` | **Passed (`0`)** | Zero errors or warnings |
| Full Vitest Suite | `npm --prefix apps/web run test -- --maxWorkers=2` | All **24** test files (**90** test cases) | **Passed (`24/24` files, `90/90` tests)** | Updated `tests/p19-launch-audit.test.tsx` to expect `/admin/` in `robots.ts` disallow list |
| Next.js Production Build | `npm --prefix apps/web run build` | Full App Router + API + Static Generation | **Passed (`0`)** | Compiled in `59s`; generated `15/15` static pages; ran outside sandbox because sandbox `.next` file locks blocked `recursiveDelete` |

## 2. Analytics & Attribution Test Coverage Breakdown

| Test File | Tests | Verified Behaviors |
|---|---|---|
| `apps/web/tests/phase1-ga4-consent.test.tsx` | `4` passed | Strict consent gating (no `gtag.js` before acceptance), DNT/GPC auto-denial, SPA route `page_view` + `service_page_view` deduplication, PII key & email/phone stripping, CSP allowlist check |
| `apps/web/tests/phase2-attribution.test.ts` | `4` passed | UTM lowercase-underscore normalization + unsafe char stripping, `first_touch` immutability across repeat/direct visits, search engine `organic_search` vs `referral` classification, internal navigation preservation, consent-gated `navosys_attr` cookie flushing |
| `apps/web/tests/phase3-lead-attribution.test.tsx` | `3` passed | Server attribution resolution from payload + `navosys_attr` cookie + direct UTMs on `/api/leads` and `/api/leads/unverified`, `contact_form_start` once, conversion events firing strictly after HTTP 2xx with zero PII |
| `apps/web/tests/phase4-utm-builder.test.tsx` | `2` passed | `/admin/` disallow directive in `robots()`, Strapi admin role check + HMAC signed cookie verification + tamper detection, `/admin/analytics/utm-builder` URL generation, validation, copy & reset |
| `apps/web/tests/phase6-analytics-dashboard.test.tsx` | `5` passed | `401` enforcement on `/api/admin/analytics/report` and `/api/admin/analytics/export`, first-touch vs latest-touch aggregation, filters & pagination, CSV formula-injection neutralization (`= + - @`), GA4 Data API unavailable fallback & mocked RS256 OAuth + `runReport` integration, dashboard UI rendering & mode switch |
| Existing regression suite (`19` files) | `72` passed | OTP verification, lead capture/validation/mailer, SEO/routing/sitemap, layout/navigation, design system, service/industry/case study/insights rendering |

## 3. What Was Verified Locally vs. Pending Live Environments

### Implemented & Locally Tested
- Consent Mode v2 banner, conditional GA4 `gtag.js` injection, SPA deduplicated events, and PII sanitization.
- Client & server attribution engine (`first_touch`, `latest_touch`, UTM normalization, search/referral/direct logic, `navosys_attr` cookie).
- Strapi `api::lead.lead` schema extension and `/api/leads` + `/api/leads/unverified` attribution persistence.
- Strapi Admin login flow (`POST /admin/login` + `GET /admin/users/me`), signed session cookies, `/admin/analytics`, `/admin/analytics/utm-builder`, `/api/admin/analytics/report`, and formula-safe `/api/admin/analytics/export`.
- GA4 Data API v1 client (`node:crypto` RS256 JWT + token/report caching) tested against mocked Google OAuth/GA4 HTTP responses and unconfigured fallback.

### Implemented but Not Externally Verified (Requires Live Credentials / Deployment)
- Live GA4 Realtime / DebugView event delivery on `https://navosys.in` (awaiting `NEXT_PUBLIC_GA_MEASUREMENT_ID` in Vercel).
- Live GA4 Data API v1 reporting query against a production Google Analytics property (awaiting `GA4_PROPERTY_ID`, `GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY`).
- Live Strapi 5 startup schema migration against production Neon PostgreSQL on the Oracle Cloud VM (`cms/src/api/lead/content-types/lead/schema.json`).
