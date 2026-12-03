import type { Metadata } from "next";
import { Suspense } from "react";
import { AnalyticsConsentAndGa4 } from "@/components/analytics/AnalyticsConsentAndGa4";
import { Footer, Header, StickyConversionBar } from "@/components/layout";
import { WebVitalsAndCtaTracker } from "@/components/telemetry/WebVitalsAndCtaTracker";
import { getSiteBaseUrl } from "@/lib/seo/metadata";
import { getGlobalLayoutData } from "@/lib/strapi/global";
import "../styles/globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const layout = await getGlobalLayoutData();
  const faviconUrl = layout.global.favicon?.url || "/brand/navosys-favicon.svg";
  const siteBaseUrl = getSiteBaseUrl(layout.global);
  const title = layout.global.defaultSeoTitle || "NAVOSYS — Enterprise Technology Services";
  const description =
    layout.global.defaultSeoDescription ||
    "Enterprise Cloud & IT Solutions, AI & Intelligent Automation, Software Engineering, and Data & Analytics.";

  let metadataBase: URL | undefined;
  try {
    metadataBase = new URL(siteBaseUrl);
  } catch {
    metadataBase = undefined;
  }

  return {
    ...(metadataBase ? { metadataBase } : {}),
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: layout.global.siteName || "NAVOSYS",
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    icons: {
      icon: [{ url: faviconUrl, type: "image/svg+xml" }],
      apple: "/brand/navosys-favicon.svg",
      shortcut: faviconUrl,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const layout = await getGlobalLayoutData();

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-canvas text-navy antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-canvas focus:outline-2 focus:outline-offset-2 focus:outline-navy"
        >
          Skip to main content
        </a>
        <Header layout={layout} />
        <div className="flex-1">{children}</div>
        <Footer layout={layout} />
        <StickyConversionBar
          config={layout.global.conversionConfig}
          fallbackPrimaryCta={layout.global.primaryCta}
          fallbackSecondaryCta={layout.global.secondaryCta}
          brandMark={layout.global.brandMark}
        />
        <WebVitalsAndCtaTracker />
        <Suspense fallback={null}>
          <AnalyticsConsentAndGa4 />
        </Suspense>
      </body>
    </html>
  );
}
