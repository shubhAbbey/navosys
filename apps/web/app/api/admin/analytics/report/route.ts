import { NextResponse } from "next/server";
import { getCombinedAnalyticsReport } from "@/lib/analytics/combined-report";
import { getAuthenticatedAdminUser } from "@/lib/auth/strapi-admin";

function searchParamsToRecord(
  searchParams: URLSearchParams
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const [key, value] of searchParams.entries()) {
    out[key] = value;
  }
  return out;
}

export async function GET(request: Request): Promise<Response> {
  const adminUser = await getAuthenticatedAdminUser();
  if (!adminUser) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const url = new URL(request.url);
  const result = await getCombinedAnalyticsReport(
    searchParamsToRecord(url.searchParams)
  );

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
