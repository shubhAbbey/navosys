import type { Metadata } from "next";
import { AdminLoginCard } from "@/components/admin/AdminLoginCard";
import { AdminShellNav } from "@/components/admin/AdminShellNav";
import { UtmBuilderClient } from "@/components/admin/UtmBuilderClient";
import { getDiscoverablePublicRoutes } from "@/lib/analytics/route-discovery";
import { getAuthenticatedAdminUser } from "@/lib/auth/strapi-admin";
import { getSiteBaseUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "UTM URL Builder | NAVOSYS Admin",
  robots: { index: false, follow: false },
};

export default async function AdminUtmBuilderPage() {
  const adminUser = await getAuthenticatedAdminUser();

  if (!adminUser) {
    return (
      <main id="main-content" className="bg-canvas text-navy">
        <AdminLoginCard />
      </main>
    );
  }

  const routes = await getDiscoverablePublicRoutes();

  return (
    <main id="main-content" className="bg-canvas text-navy">
      <AdminShellNav
        userName={adminUser.name}
        userEmail={adminUser.email}
        roles={adminUser.roles}
      />
      <UtmBuilderClient
        routes={routes}
        siteOrigin={
          process.env.NEXT_PUBLIC_SITE_URL?.trim() || getSiteBaseUrl()
        }
      />
    </main>
  );
}
