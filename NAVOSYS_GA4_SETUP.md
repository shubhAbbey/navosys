# NAVOSYS Google Analytics 4 (GA4) Setup Guide

This guide covers configuring the **free GA4 Standard** property (not GA4 360) for `https://navosys.in` and optionally enabling server-side GA4 Data API reporting inside `/admin/analytics`.

## 1. Create / Verify GA4 Property & Web Data Stream

1. Open [Google Analytics](https://analytics.google.com/) and create or select the **NAVOSYS** GA4 property (Standard tier).
2. Under **Admin -> Data collection and modification -> Data streams**, add a **Web** stream:
   - **Website URL:** `https://navosys.in`
   - **Stream name:** `NAVOSYS Production Web`
   - Enable **Enhanced measurement** (Page views already handled explicitly with deduplication for App Router transitions).
3. Copy the **Measurement ID** (`G-XXXXXXXXXX`).

## 2. Configure Browser Tracking Environment Variable (Vercel)

Add the following variable to **Vercel Project Settings -> Environment Variables** (Production & Preview as needed):

```bash
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
NEXT_PUBLIC_ATTRIBUTION_WINDOW_DAYS=90
```

Notes:
- Measurement IDs are validated client-side against `/^G-[A-Z0-9]{4,20}$/i`.
- Leave `NEXT_PUBLIC_GA_MEASUREMENT_ID` blank in environments where you do not want GA4 loaded; the app degrades cleanly without errors.

## 3. Mark Key Conversion Events in GA4 Admin

Once events begin flowing from `https://navosys.in`, open **GA4 Admin -> Data display -> Events** (and **Key events**) and mark these events as **Key events**:

| Event Name | Trigger Location | Parameters Sent (PII-Free) |
|---|---|---|
| `lead_form_submit` | Any `LeadCaptureForm` HTTP 2xx response | `form_kind`, `service_interest`, `page_path`, `verification_status`, `utm_source`, `utm_medium`, `utm_campaign` |
| `quotation_request` | `quote` form HTTP 2xx response | `form_kind`, `service_interest`, `page_path`, `verification_status` |
| `consultation_request` | `consultation` form HTTP 2xx response | `form_kind`, `service_interest`, `page_path`, `verification_status` |

Additional diagnostic events emitted automatically (keep as standard events, not key conversions):
- `page_view` (App Router deduplicated)
- `service_page_view` (paths matching `/services/<slug>`)
- `contact_form_start` (first form field focus/change)
- `utm_landing` (landing URL contains any UTM parameter)
- `email_click`, `phone_click`, `whatsapp_click` (with link target redacted; zero personal phone/email strings sent)

## 4. Configure Server-Side GA4 Data API v1 (Optional)

If you want `/admin/analytics` to display GA4 **Total Users**, **Sessions**, **Page Views**, **Engaged Sessions**, and **Leads / GA4 Sessions** conversion rates alongside first-party Strapi leads:

1. In [Google Cloud Console](https://console.cloud.google.com/), create or select a project and enable the **Google Analytics Data API**.
2. Create a **Service Account** (e.g. `navosys-analytics-reader@...iam.gserviceaccount.com`) and generate a **JSON private key**.
3. In **GA4 Admin -> Property -> Property access management**, add the service account email with the **Viewer** role.
4. Copy the numeric **Property ID** from **GA4 Admin -> Property -> Property details**.
5. Set these **server-only** environment variables in Vercel (never prefix with `NEXT_PUBLIC_`):

```bash
GA4_PROPERTY_ID=123456789
GA4_CLIENT_EMAIL=navosys-analytics-reader@your-project.iam.gserviceaccount.com
GA4_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

When these three variables are absent, `/admin/analytics` displays an informational banner and continues showing all first-party lead attribution reports without failing.

## 5. Verification Checklist After Enabling `NEXT_PUBLIC_GA_MEASUREMENT_ID`

1. Visit `https://navosys.in/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=qa_smoke_test`.
2. Confirm in DevTools Network tab that `googletagmanager.com/gtag/js` does **not** load before clicking **Accept analytics** in the Mist Blue consent banner.
3. Click **Accept analytics** and verify:
   - `navosys_consent=granted` and `navosys_attr` cookies are set (`SameSite=Lax; Secure`).
   - GA4 **Realtime** / **DebugView** receives `page_view` and `utm_landing`.
4. Navigate to a service page and submit a test lead; verify `service_page_view`, `contact_form_start`, `lead_form_submit`, and zero PII fields in GA4 payloads.
