# NAVOSYS Analytics & Attribution Deployment Runbook

> **Important:** No changes have been deployed to Vercel, Oracle Cloud Strapi, or Neon PostgreSQL automatically. Follow these steps in order when deploying.

## 1. Environment Variables Summary

Reference template: `.env.example`.

### A. Next.js Frontend (Vercel)

| Variable | Visibility | Required? | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Public | Recommended (`G-XXXXXXXXXX`) | Enables GA4 browser tracking once visitor grants consent |
| `NEXT_PUBLIC_ATTRIBUTION_WINDOW_DAYS` | Public | Optional (default `90`) | Attribution persistence window in days (`1`–`365`) |
| `ADMIN_SESSION_SECRET` | Server-only | Recommended (min 32-char random secret) | Dedicated HMAC-SHA256 key signing `/admin/analytics` `httpOnly` cookies (falls back to `STRAPI_PREVIEW_SECRET` / `STRAPI_API_TOKEN` if unset) |
| `GA4_PROPERTY_ID` | Server-only | Optional | Numeric GA4 Property ID for `/admin/analytics` visitor metrics |
| `GA4_CLIENT_EMAIL` | Server-only | Optional | Google service account email with GA4 Viewer permission |
| `GA4_PRIVATE_KEY` | Server-only | Optional | Service account PEM private key (`\n` escaped cleanly in Vercel) |
| `STRAPI_URL` | Server-only | Required (existing) | Must resolve to `https://cms.navosys.in` |
| `STRAPI_API_TOKEN` | Server-only | Required (existing) | Read/write token for `/api/leads` (`api::lead.lead`) |

Generate a strong `ADMIN_SESSION_SECRET` locally before adding to Vercel:

```bash
openssl rand -base64 32
```

### B. Strapi 5 CMS (Oracle Cloud VM + Neon PostgreSQL)

No new Strapi environment variables are required. Keep existing `.env` configuration (`HOST=0.0.0.0`, `PORT=1337`, `PUBLIC_URL=https://cms.navosys.in`, Neon database settings).

## 2. Database & Strapi CMS Rollout (Oracle Cloud -> Neon PostgreSQL)

The lead schema (`cms/src/api/lead/content-types/lead/schema.json`) adds five optional, nullable attributes (`landingPage`, `initialReferrer`, `attributionSchemaVersion`, `firstTouchAttribution`, `latestTouchAttribution`). Existing leads remain completely compatible.

1. Pull/upload the updated `cms/` code (`cms/src/api/lead/content-types/lead/schema.json`) to the Oracle Cloud VM (`~/navosys/cms`).
2. Rebuild Strapi admin/dist on the OCI VM (or deploy built tarball) and restart PM2:

```bash
cd ~/navosys/cms
npm ci --omit=dev
npm run build
pm2 restart navosys-cms
pm2 logs navosys-cms --lines 50
```

Strapi 5 automatically reconciles the new nullable columns (`landing_page`, `initial_referrer`, `attribution_schema_version`, `first_touch_attribution`, `latest_touch_attribution`) on Neon PostgreSQL at startup without dropping existing rows.

3. Verify the existing API token still creates & reads `/api/leads` without 403/500 errors.

## 3. Next.js Web Rollout (Vercel)

1. Confirm all Vercel environment variables from Section 1A are saved.
2. Push changes to your deployment branch (or trigger Vercel deploy).
3. Verify Vercel build passes (`npm --prefix apps/web run build` exits `0`).

## 4. Post-Deployment Smoke Checks

1. **Consent & CSP:** Open `https://navosys.in`, open DevTools Console/Network:
   - Confirm zero CSP console violations.
   - Confirm `gtag/js` does **not** execute prior to consent banner acceptance.
2. **UTM Attribution & Lead Storage:**
   - Open `https://navosys.in/services/ai-integration?utm_source=linkedin&utm_medium=organic_social&utm_campaign=post_deploy_check`.
   - Accept analytics consent.
   - Submit a test lead on `/contact/get-quote` and confirm `firstTouchAttribution` and `latestTouchAttribution` are stored in Strapi Content Manager -> **Lead**.
3. **Admin Portal:**
   - Visit `https://navosys.in/admin/analytics`.
   - Sign in with a Strapi Admin account (`Super Admin`, `Admin`, or `Editor`).
   - Verify the test lead appears, filter/CSV export works, and `/admin/analytics/utm-builder` generates valid UTM URLs.
4. **Crawler & Header Verification:**
   - Confirm `https://navosys.in/robots.txt` contains `Disallow: /admin/`.
   - Confirm `https://navosys.in/sitemap.xml` remains clean with zero UTM parameters and no `/admin/*` entries.
