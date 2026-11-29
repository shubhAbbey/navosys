import { NextResponse } from "next/server";
import { getStrapiBaseUrl } from "@/lib/strapi/client";

export const dynamic = "force-dynamic";

async function probeStrapiHealth(): Promise<boolean> {
  const strapiBase = getStrapiBaseUrl();
  try {
    const response = await fetch(`${strapiBase}/_health`, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (response.ok || response.status === 204) {
      return true;
    }

    const apiProbe = await fetch(
      `${strapiBase}/api/global-setting?fields[0]=siteName`,
      {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      }
    );
    return apiProbe.ok;
  } catch {
    return false;
  }
}

/**
 * Operational readiness and liveness probe for container orchestration, Nginx, and monitoring.
 * Pass `?strict=true` to require live Strapi CMS connectivity (returns 503 if unreachable).
 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const strict = searchParams.get("strict") === "true";
  const cmsReachable = await probeStrapiHealth();
  const ok = strict ? cmsReachable : true;

  return NextResponse.json(
    {
      ok,
      status: cmsReachable ? "ok" : "degraded",
      service: "navosys-web",
      cmsReachable,
      timestamp: new Date().toISOString(),
    },
    {
      status: ok ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
