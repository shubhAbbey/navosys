import { NextRequest, NextResponse } from "next/server";
import {
  CONSENT_REGION_COOKIE_NAME,
  resolveConsentRegionMode,
} from "@/lib/analytics/consent";

const REGION_COOKIE_MAX_AGE_SECONDS = 24 * 60 * 60; // 24 hours

/**
 * Sets a coarse non-identifying consent-mode region cookie ("strict" for EEA/UK/CH/unknown,
 * "standard" elsewhere) from edge geo headers so GA4 consent gating respects regional laws.
 */
export function middleware(request: NextRequest): NextResponse {
  const response = NextResponse.next();

  const rawCountry =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    null;

  const mode = resolveConsentRegionMode(rawCountry);
  const existing = request.cookies.get(CONSENT_REGION_COOKIE_NAME)?.value;

  if (existing !== mode) {
    response.cookies.set(CONSENT_REGION_COOKIE_NAME, mode, {
      path: "/",
      maxAge: REGION_COOKIE_MAX_AGE_SECONDS,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      httpOnly: false,
    });
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|admin|favicon.ico|icon.svg|robots.txt|sitemap.xml|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff2?)$).*)",
  ],
};
