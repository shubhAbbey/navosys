import Image from "next/image";
import Link from "next/link";
import { isLocalMediaUrl } from "@/lib/strapi/client";
import { DEFAULT_MASTER_LOGO_LIGHT } from "@/lib/strapi/global";
import type { SiteLayoutData } from "@/types/cms";
import { AnnouncementBar } from "./AnnouncementBar";
import { HeaderNav } from "./HeaderNav";

export interface HeaderProps {
  layout: SiteLayoutData;
}

/**
 * Clean, minimal sticky header in the Mist Blue theme driven by Strapi Global Settings.
 */
export function Header({ layout }: HeaderProps) {
  const { global, headerNav } = layout;
  const logo = global.logoLight ?? DEFAULT_MASTER_LOGO_LIGHT;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
      <AnnouncementBar announcement={global.announcement} />

      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label={`${global.siteName} home`}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          <Image
            src={logo.url}
            alt={logo.alternativeText || `${global.siteName} logo`}
            width={logo.width ?? 2009}
            height={logo.height ?? 344}
            unoptimized={isLocalMediaUrl(logo.url)}
            priority
            className="h-8 w-auto shrink-0 sm:h-9"
          />
        </Link>

        <HeaderNav
          items={headerNav}
          primaryCta={global.primaryCta}
          secondaryCta={global.secondaryCta}
          brandMark={global.brandMark}
          siteName={global.siteName}
        />
      </div>
    </header>
  );
}
