import { NextResponse } from "next/server";
import {
  exportLeadsToCsv,
  fetchStrapiLeadReport,
  parseAnalyticsFilters,
} from "@/lib/analytics/lead-reports";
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
  const { filters, dateValidationError } = parseAnalyticsFilters(
    searchParamsToRecord(url.searchParams)
  );
  if (dateValidationError) {
    return NextResponse.json(
      { ok: false, error: dateValidationError },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const report = await fetchStrapiLeadReport(filters);
  if (!report.ok) {
    return NextResponse.json(
      { ok: false, error: report.error },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }

  const csvContent = exportLeadsToCsv(report.allFilteredLeads);
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new Response(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="navosys-lead-attribution-${dateStamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
