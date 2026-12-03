# NAVOSYS Analytics, UTM Tracking & Lead Attribution Architecture

## 1. Hybrid Architecture Overview

NAVOSYS (`https://navosys.in`) uses a privacy-preserving, dual-layer hybrid analytics and attribution architecture designed around the existing infrastructure stack:

- **Google Analytics 4 (`gtag.js`, Standard):** Measures consented website traffic, page/service engagement, SPA route navigation, UTM acquisition sessions, and privacy-safe conversion events (strictly zero PII).
- **First-Party Attribution Engine & Lead Storage (Next.js + Strapi 5 + Neon PostgreSQL):** Captures `first_touch` and `latest_touch` marketing attribution, landing pages, referrers, and normalized UTM tags, persisting them alongside lead records in `api::lead.lead` without replacing existing lead submission, OTP verification, or email notification flows.
- **Authenticated Internal Admin Suite (`/admin/analytics` & `/admin/analytics/utm-builder`):** Protected via Strapi 5 Admin authentication (`POST /admin/login` + `GET /admin/users/me`) and HMAC-SHA256 `httpOnly` session cookies (`navosys_admin_session`). Optionally enriches first-party lead reports with GA4 Data API v1 visitor/session metrics when server-side service account credentials are provided.

## 2. Data & Control Flow

```text
Visitor lands on https://navosys.in/services/ai-integration?utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_integration_launch
  │
  ├──► [Client: apps/web/lib/analytics/consent.ts + AnalyticsConsentAndGa4.tsx]
  │       ├─ Checks DNT / Global Privacy Control (automatic denial when enabled)
  │       ├─ Initializes Consent Mode v2 (ad_storage, analytics_storage, ad_user_data, ad_personalization = "denied")
  │       ├─ Shows Mist Blue consent banner if undecided
  │       └─ Loads https://www.googletagmanager.com/gtag/js ONLY when consent === "granted" and NEXT_PUBLIC_GA_MEASUREMENT_ID is valid
  │
  ├──► [Client: apps/web/lib/analytics/attribution.ts]
  │       ├─ Normalizes UTMs via normalizeUtmValue() (lowercase_with_underscores)
  │       ├─ Classifies traffic_category: utm_campaign | organic_search | referral | direct | unknown
  │       ├─ Preserves first_touch permanently (never overwritten by repeat visits or direct navigation)
  │       ├─ Updates latest_touch on new external campaigns / organic / referral entries
  │       └─ Persists navosys_attr cookie (default 90 days) only when consent === "granted"; keeps transient memory before grant
  │
  ├──► [Conversion: apps/web/components/forms/LeadCaptureForm.tsx]
  │       ├─ Fires GA4 contact_form_start once on first interaction
  │       ├─ Submits payload + attribution snapshot to /api/leads or /api/leads/unverified
  │       ├─ Fires GA4 lead_form_submit + quotation_request / consultation_request ONLY on HTTP 2xx success (zero PII)
  │       └─ Captures email_click / phone_click / whatsapp_click without personal contact values
  │
  └──► [Server Validation & Storage: server-attribution.ts -> Strapi api::lead.lead -> Neon PostgreSQL]
          ├─ Validates/sanitizes client attribution snapshot, navosys_attr cookie fallback, and direct UTMs
          └─ Persists landingPage, initialReferrer, attributionSchemaVersion, firstTouchAttribution, latestTouchAttribution
```

## 3. Core Modules & Responsibilities

| Layer | File | Responsibility |
|---|---|---|
| Consent Management | `apps/web/lib/analytics/consent.ts` | Cookie `navosys_consent` (`180` days), DNT/GPC auto-denial, custom consent events |
| GA4 Wrapper & PII Filter | `apps/web/lib/analytics/ga4.ts` | Measurement ID validation, deduplicated SPA `page_view`, PII key & email/phone pattern stripping |
| Consent Banner & Tracker | `apps/web/components/analytics/AnalyticsConsentAndGa4.tsx` | Consent Mode v2 default-denied script, conditional GA4 load, route-change tracking, outbound contact link listener |
| UTM Normalization & Builder | `apps/web/lib/analytics/utm.ts` | Standard source/medium lists, `normalizeUtmValue`, `buildTrackedUtmUrl` |
| Attribution State Engine | `apps/web/lib/analytics/attribution.ts` | `first_touch` / `latest_touch` resolution, search engine detection, cookie serialization (`navosys_attr`) |
| Server Lead Attribution | `apps/web/lib/analytics/server-attribution.ts` | Merges payload attribution, cookie fallback, and form UTMs for `/api/leads` and `/api/leads/unverified` |
| Route Discovery | `apps/web/lib/analytics/route-discovery.ts` | Reads App Router static routes + Strapi published slugs for the UTM Builder |
| Strapi Lead Schema | `cms/src/api/lead/content-types/lead/schema.json` | Adds `landingPage`, `initialReferrer`, `attributionSchemaVersion`, `firstTouchAttribution`, `latestTouchAttribution` |
| Admin Session Auth | `apps/web/lib/auth/strapi-admin.ts` | Verifies Strapi Admin credentials (`Super Admin` / `Admin` / `Editor`), issues signed `httpOnly` cookie `navosys_admin_session` (`8` hours) |
| Lead Reporting Engine | `apps/web/lib/analytics/lead-reports.ts` | Server-side aggregation by source, campaign, landing page, country (`countryCode`), service + formula-safe CSV export |
| Optional GA4 Data API | `apps/web/lib/analytics/ga4-reporting.ts` | RS256 Service Account JWT + GA4 `v1beta:runReport` with `60s` report cache and graceful unconfigured fallback |
| Combined Admin Report | `apps/web/lib/analytics/combined-report.ts` | Merges first-party Strapi lead breakdowns with optional GA4 session/user counts and explicit `Leads / GA4 Sessions` rate |
| Security Headers & SEO | `apps/web/lib/security/headers.ts`, `apps/web/app/robots.ts` | CSP allowlist for `googletagmanager.com` and `google-analytics.com`; `/admin/` disallowed from indexing |

## 4. Privacy & Security Guardrails

1. **Zero PII in GA4:** `sanitizeGaEventParams()` drops blocked personal fields (`email`, `workEmail`, `phone`, `fullName`, `company`, `message`, `otp`, etc.) and regex-filters email-like or phone-like values before `gtag("event", ...)` executes.
2. **Consent-Gated Tracking:** `gtag.js` script tags are not injected and `navosys_attr` cookies are not written until explicit visitor consent (`navosys_consent=granted`), with automatic denial when browser DNT or Global Privacy Control (`globalPrivacyControl`) is active.
3. **No IP Geolocation Guessing:** First-party Country Breakdown uses only the visitor's explicitly submitted telephone prefix (`countryCode` mapped via `COUNTRY_CODE_OPTIONS`). Optional geographic traffic counts come solely from GA4 Data API v1 when configured.
4. **Admin Isolation:** `/admin/analytics`, `/admin/analytics/utm-builder`, `/api/admin/analytics/report`, and `/api/admin/analytics/export` require a valid signed `navosys_admin_session` cookie backed by Strapi Admin roles (`strapi-super-admin`, `strapi-admin`, `strapi-editor`).
5. **CSV Formula Injection Protection:** `escapeCsvCell()` prefixes leading `=`, `+`, `-`, `@`, tab, or CR characters with `'` to neutralize spreadsheet formula execution.
