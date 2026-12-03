import type { Metadata } from "next";
import { AdminLoginCard } from "@/components/admin/AdminLoginCard";
import { AdminShellNav } from "@/components/admin/AdminShellNav";
import { AnalyticsDashboardClient } from "@/components/admin/AnalyticsDashboardClient";
import { getCombinedAnalyticsReport } from "@/lib/analytics/combined-report";
import { getAuthenticatedAdminUser } from "@/lib/auth/strapi-admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Analytics Dashboard | NAVOSYS Admin",
  robots: { index: false, follow: false },
};

export default async function AdminAnalyticsDashboardPage() {
  const adminUser = await getAuthenticatedAdminUser();

  if (!adminUser) {
    return (
      <main id="main-content" className="bg-canvas text-navy">
        <AdminLoginCard />
      </main>
    );
  }

  const initialReport = await getCombinedAnalyticsReport({});

  return (
    <main id="main-content" className="bg-canvas text-navy">
      <AdminShellNav
        userName={adminUser.name}
        userEmail={adminUser.email}
        roles={adminUser.roles}
      />
      <AnalyticsDashboardClient
        initialData={initialReport.ok ? initialReport : null}
        initialError={initialReport.ok ? null : initialReport.error}
      />
    </main>
  );
}
