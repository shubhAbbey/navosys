import { afterEach, describe, expect, it } from "vitest";
import {
  ATTRIBUTION_COOKIE_NAME,
  flushAttributionOnConsentGrant,
  getStoredAttribution,
  recordAttributionVisit,
  resetTransientAttributionForTests,
  sanitizeServerAttributionSnapshot,
} from "@/lib/analytics/attribution";
import {
  CONSENT_COOKIE_NAME,
  CONSENT_REGION_COOKIE_NAME,
  saveConsentChoice,
} from "@/lib/analytics/consent";
import { buildTrackedUtmUrl, normalizeUtmValue } from "@/lib/analytics/utm";

function clearCookies() {
  document.cookie = `${CONSENT_COOKIE_NAME}=; Path=/; Max-Age=0`;
  document.cookie = `${CONSENT_REGION_COOKIE_NAME}=; Path=/; Max-Age=0`;
  document.cookie = `${ATTRIBUTION_COOKIE_NAME}=; Path=/; Max-Age=0`;
}

describe("Phase 2 — First-Party UTM Normalization & Attribution Engine", () => {
  afterEach(() => {
    clearCookies();
    resetTransientAttributionForTests();
  });

  it("normalizes UTM values consistently and validates UTM URL construction", () => {
    expect(normalizeUtmValue(" LinkedIn  Organic ")).toBe("linkedin_organic");
    expect(normalizeUtmValue("AI Integration Launch")).toBe(
      "ai_integration_launch"
    );
    expect(normalizeUtmValue("<script>alert(1)</script>")).toBeNull();

    const built = buildTrackedUtmUrl({
      destination: "https://navosys.in/services/ai-integration?ref=hero",
      utmSource: "LinkedIn",
      utmMedium: "Organic Social",
      utmCampaign: "AI Integration Launch",
      utmContent: "founder_post_01",
      utmTerm: "ai_automation",
    });

    expect(built.ok).toBe(true);
    if (built.ok) {
      expect(built.url).toBe(
        "https://navosys.in/services/ai-integration?ref=hero&utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_integration_launch&utm_content=founder_post_01&utm_term=ai_automation"
      );
      expect(built.isExternal).toBe(false);
    }

    expect(
      buildTrackedUtmUrl({
        destination: "javascript:alert(1)",
        utmSource: "linkedin",
        utmMedium: "organic_social",
        utmCampaign: "test",
      }).ok
    ).toBe(false);
  });

  it("preserves first-touch while updating latest-touch on new campaign and ignoring direct/internal visits", () => {
    saveConsentChoice("granted");

    // 1. Initial LinkedIn UTM landing
    const firstVisit = recordAttributionVisit({
      pagePath: "/services/ai-integration",
      fullUrl:
        "https://navosys.in/services/ai-integration?utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_integration_launch",
      searchParams: new URLSearchParams(
        "utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_integration_launch"
      ),
      rawReferrer: "https://www.linkedin.com/",
      currentHost: "navosys.in",
      nowMs: 1_700_000_000_000,
    });
    expect(firstVisit.isNewUtmLanding).toBe(true);
    expect(firstVisit.state.first_touch?.utm_source).toBe("linkedin");
    expect(firstVisit.state.latest_touch?.utm_source).toBe("linkedin");

    // 2. Internal navigation to contact page preserves both
    const internalNav = recordAttributionVisit({
      pagePath: "/contact/get-quote",
      fullUrl: "https://navosys.in/contact/get-quote?service=ai-integration",
      searchParams: new URLSearchParams("service=ai-integration"),
      rawReferrer: "https://navosys.in/services/ai-integration",
      currentHost: "navosys.in",
      nowMs: 1_700_000_060_000,
    });
    expect(internalNav.isNewUtmLanding).toBe(false);
    expect(internalNav.state.first_touch?.utm_source).toBe("linkedin");
    expect(internalNav.state.latest_touch?.utm_source).toBe("linkedin");

    // 3. Subsequent Google CPC campaign updates latest_touch ONLY (first_touch stays LinkedIn)
    const paidVisit = recordAttributionVisit({
      pagePath: "/services/ai-agents",
      fullUrl:
        "https://navosys.in/services/ai-agents?utm_source=google&utm_medium=cpc&utm_campaign=ai_agents_promotion",
      searchParams: new URLSearchParams(
        "utm_source=google&utm_medium=cpc&utm_campaign=ai_agents_promotion"
      ),
      currentHost: "navosys.in",
      nowMs: 1_700_100_000_000,
    });
    expect(paidVisit.isNewUtmLanding).toBe(true);
    expect(paidVisit.state.first_touch?.utm_source).toBe("linkedin");
    expect(paidVisit.state.latest_touch?.utm_source).toBe("google");
    expect(paidVisit.state.latest_touch?.utm_medium).toBe("cpc");

    // 4. Direct return visit preserves both first_touch and latest_touch
    const directReturn = recordAttributionVisit({
      pagePath: "/",
      fullUrl: "https://navosys.in/",
      searchParams: new URLSearchParams(),
      rawReferrer: "",
      currentHost: "navosys.in",
      nowMs: 1_700_200_000_000,
    });
    expect(directReturn.state.first_touch?.utm_source).toBe("linkedin");
    expect(directReturn.state.latest_touch?.utm_source).toBe("google");
  });

  it("recognizes organic search and external referrals without inventing UTMs and honors expiry/consent", () => {
    // Before consent in UK/EU strict mode: kept transient in memory, no persistent attribution cookie written
    document.cookie = `${CONSENT_REGION_COOKIE_NAME}=strict; Path=/`;
    recordAttributionVisit({
      pagePath: "/services/cloud-migration",
      fullUrl: "https://navosys.in/services/cloud-migration",
      searchParams: new URLSearchParams(),
      rawReferrer: "https://www.google.com/search?q=cloud+migration",
      currentHost: "navosys.in",
      nowMs: 1_700_000_000_000,
    });
    expect(document.cookie).not.toContain(ATTRIBUTION_COOKIE_NAME);

    saveConsentChoice("granted");
    flushAttributionOnConsentGrant(90);
    expect(document.cookie).toContain(ATTRIBUTION_COOKIE_NAME);

    const active = getStoredAttribution(1_700_000_005_000);
    expect(active?.first_touch?.traffic_category).toBe("organic_search");
    expect(active?.first_touch?.utm_source).toBeNull();
    expect(active?.first_touch?.referrer_domain).toBe("www.google.com");

    // Expired past 90 days returns null
    const expired = getStoredAttribution(
      1_700_000_000_000 + 91 * 24 * 60 * 60 * 1000
    );
    expect(expired).toBeNull();
  });

  it("validates and strips malformed client attribution payloads server-side", () => {
    const validated = sanitizeServerAttributionSnapshot({
      first_touch: {
        utm_source: "LinkedIn",
        utm_medium: "Organic Social",
        utm_campaign: "Launch",
        traffic_category: "utm_campaign",
        landing_page: "//evil.example",
        referrer: "javascript:alert(1)",
      },
      latest_touch: "corrupt",
    });

    expect(validated.firstTouch?.utm_source).toBe("linkedin");
    expect(validated.firstTouch?.utm_medium).toBe("organic_social");
    expect(validated.firstTouch?.landing_page).toBe("/");
    expect(validated.firstTouch?.referrer).toBeNull();
    expect(validated.latestTouch).toBeNull();
  });
});
