# Phase 18 Implementation Report — Conversion Optimization & Pervasive CTA Audit

## Status

`IMPLEMENTED` — `AWAITING ACCEPTANCE`

## Scope Delivered

1. **CMS-Configurable Conversion & CTA Tracking Schema (`cms/`):**
   - Added optional `trackingId` attribute to `cms/src/components/shared/cta.json`.
   - Added `cms/src/components/shared/conversion-config.json` defining sticky desktop prompt and mobile bottom bar controls (`stickyEnabled`, `mobileBarEnabled`, `dismissible`, `scrollThresholdPx`, `eyebrow`, `headline`, `primaryCta`, `secondaryCta`, `excludedPaths`, `excludedPageTypes`, `enableOverviewEndCta`).
   - Added `conversionConfig` component attribute to `cms/src/api/global-setting/content-types/global-setting/schema.json`.
   - Extended `page.pageType` enum in `cms/src/api/page/content-types/page/schema.json` to include `"careers"` alongside `"legal"` and `"contact"`.
   - Updated `cms/src/bootstrap/seed-p04.ts` to populate header CTA `trackingId` values and default `conversionConfig`.
   - Added `cms/src/bootstrap/seed-p18.ts` (wired in `cms/src/index.ts`) to idempotently seed clean, non-promotional legal pages (`/privacy`, `/terms`, `/cookie-policy` with `pageType: "legal"`) and `/careers` (`pageType: "careers"`).

2. **Conversion Audit Helper & Global Normalization (`apps/web/`):**
   - Created `apps/web/lib/conversion/cta-audit.ts` providing `shouldSuppressConversionUi`, `buildCtaTrackingProps`, `hasExplicitConversionSection`, and default route/pageType exclusion lists.
   - Updated `apps/web/types/cms.ts` and `apps/web/lib/strapi/global.ts` (`GLOBAL_SETTING_QUERY`, `DEFAULT_CONVERSION_CONFIG`, `normalizeConversionConfig`, `normalizeGlobalSettings`).

3. **Pervasive CTA Instrumentation & Subtle Sticky UI (`apps/web/`):**
   - Created `apps/web/components/layout/StickyConversionBar.tsx` and mounted it inside `apps/web/app/layout.tsx`:
     - Desktop (`md:` and up): subtle Mist Blue bottom-right floating prompt activated after `scrollThresholdPx`.
     - Mobile (`< md`): docked bottom quick-action bar with accessible `min-h-10` conversion actions.
     - Keyboard-accessible dismiss controls persisted in `sessionStorage` (`navosys:sticky-cta:dismissed`).
     - Suppressed cleanly on `/contact/*`, `/privacy`, `/terms`, `/cookie-policy`, `/legal/*`, and `/careers/*`.
   - Added deterministic `data-cta-id`, `data-cta-placement`, and `data-cta-context` attributes across:
     - `HeaderNav` (desktop & mobile menu CTAs)
     - `AnnouncementBar`
     - `SectionCtaPair`, `CtaBannerSection`, and `FormPlaceholderSection`
     - Contextual hero & end-of-page CTAs on `ServiceDetailView`, `IndustryDetailView`, `CaseStudyDetailView`, and `ArticleDetailView`
   - Audited `apps/web/app/[[...slug]]/page.tsx` `renderOverviewWithCatalog` so overview catalog routes render a restrained end-of-page conversion banner if Strapi does not already specify one, while suppressing injected CTAs on `contact`, `legal`, and `careers` routes.

4. **Verification Suite:**
   - Added `apps/web/tests/p18-conversion-audit.test.tsx` covering route/pageType exclusion logic, CTA tracking attributes, contextual service/industry/article CTA placement, end-of-page suppression checks, sticky desktop & mobile bar visibility, dismiss persistence, and global settings normalization.
   - Verified in sandbox after final edits:
     - `npx --prefix cms tsc -p cms/tsconfig.json --noEmit --incremental false`: passed (exit `0`).
     - `npx --prefix apps/web tsc -p apps/web/tsconfig.json --noEmit --incremental false`: passed (exit `0`).
     - `npx --prefix apps/web eslint -c apps/web/eslint.config.mjs --no-cache apps/web/app apps/web/components apps/web/lib apps/web/tests apps/web/next.config.ts`: passed (exit `0`).
     - `npm --prefix apps/web run test -- --maxWorkers=2`: **13 passed (13) test files, 51 passed (51) tests**.
   - Local action required outside sandbox: restart local Strapi (`npm run cms:dev`) and Postgres (`npm run db:up`) so `seedGlobalLayout` + `seedConversionAudit` apply the new `conversionConfig` schema and seed `/privacy`, `/terms`, `/cookie-policy`, and `/careers`, and run `npm --prefix apps/web run build` locally.

