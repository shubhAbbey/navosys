import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UtmBuilderClient } from "@/components/admin/UtmBuilderClient";
import robots from "@/app/robots";
import {
  createSignedAdminSessionCookie,
  isAuthorizedStrapiAdminRole,
  verifySignedAdminSessionCookie,
} from "@/lib/auth/strapi-admin";

describe("Phase 4 — Strapi Admin Auth & UTM URL Builder", () => {
  it("disallows /admin/ in robots.txt and signs/verifies Strapi admin cookies securely", () => {
    const robotsCfg = robots();
    const rule = Array.isArray(robotsCfg.rules)
      ? robotsCfg.rules[0]
      : robotsCfg.rules;
    expect(rule.disallow).toContain("/admin/");

    expect(isAuthorizedStrapiAdminRole(["strapi-super-admin"])).toBe(true);
    expect(isAuthorizedStrapiAdminRole(["public"])).toBe(false);

    const cookie = createSignedAdminSessionCookie({
      id: 1,
      email: "founder@navosys.in",
      name: "Shubham",
      roles: ["strapi-super-admin"],
      strapiToken: "jwt-123",
      exp: Date.now() + 60_000,
    });
    expect(cookie).toBeTruthy();

    const verified = verifySignedAdminSessionCookie(cookie);
    expect(verified?.email).toBe("founder@navosys.in");
    expect(verifySignedAdminSessionCookie(`${cookie}tamper`)).toBeNull();
  });

  it("generates, validates, copies, and resets UTM URLs for discovered NAVOSYS routes", () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(
      <UtmBuilderClient
        routes={[
          {
            path: "/services/ai-integration",
            label: "AI Integration (/services/ai-integration)",
            group: "Services",
          },
          {
            path: "/contact/get-quote?service=cloud-migration",
            label: "Quote Cloud (/contact/get-quote?service=cloud-migration)",
            group: "Conversion",
          },
        ]}
        siteOrigin="https://navosys.in"
      />
    );

    fireEvent.change(screen.getByLabelText(/Content \(utm_content\)/), {
      target: { value: "founder_post_01" },
    });
    fireEvent.change(screen.getByLabelText(/Term \/ Keyword \(utm_term\)/), {
      target: { value: "ai_automation" },
    });

    expect(
      screen.getByText(
        "https://navosys.in/services/ai-integration?utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_integration_launch&utm_content=founder_post_01&utm_term=ai_automation"
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Copy URL" }));
    expect(writeText).toHaveBeenCalledWith(
      "https://navosys.in/services/ai-integration?utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_integration_launch&utm_content=founder_post_01&utm_term=ai_automation"
    );

    // Switching to custom external URL flags external domain badge cleanly
    fireEvent.click(
      screen.getByRole("button", { name: "Custom Destination URL" })
    );
    fireEvent.change(screen.getByLabelText(/Custom Destination URL or Path/), {
      target: { value: "https://partner.example.com/offer?utm_source=old" },
    });
    expect(screen.getByText("External Domain")).toBeInTheDocument();
    expect(
      screen.getByText(
        "https://partner.example.com/offer?utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_integration_launch&utm_content=founder_post_01&utm_term=ai_automation"
      )
    ).toBeInTheDocument();

    // Reset clears optional fields & campaign cleanly
    fireEvent.click(screen.getByRole("button", { name: "Reset Form" }));
    expect(screen.getByText("Incomplete / Invalid")).toBeInTheDocument();
  });
});
