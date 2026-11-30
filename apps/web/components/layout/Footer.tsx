import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  Container,
  MailIcon,
  MapPinIcon,
} from "@/components/ui";
import { isLocalMediaUrl } from "@/lib/strapi/client";
import {
  DEFAULT_BRAND_MARK_DARK,
  DEFAULT_MASTER_LOGO_DARK,
} from "@/lib/strapi/global";
import type { CmsLink, SiteLayoutData } from "@/types/cms";

export interface FooterProps {
  layout: SiteLayoutData;
}

function FooterNavLink({ link }: { link: CmsLink }) {
  const className =
    "inline-flex min-h-8 items-center text-sm text-mist transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  if (link.isExternal || link.openInNewTab) {
    return (
      <a
        href={link.url}
        target={link.openInNewTab ? "_blank" : undefined}
        rel={link.openInNewTab ? "noopener noreferrer" : undefined}
        className={className}
      >
        {link.label}
      </a>
    );
  }

  return (
    <Link href={link.url} className={className}>
      {link.label}
    </Link>
  );
}

/**
 * Contrast Mist Navy footer driven by Strapi Global Settings and Navigation Menus.
 */
export function Footer({ layout }: FooterProps) {
  const { global, footerColumns } = layout;
  const brandMarkDark = global.brandMarkDark ?? DEFAULT_BRAND_MARK_DARK;
  const logo = global.logoDark ?? DEFAULT_MASTER_LOGO_DARK;

  return (
    <footer className="border-t border-[#38506B] bg-navy text-canvas [&_*]:focus-visible:outline-white">
      <Container size="wide" className="py-14 sm:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Brand & Contact Summary */}
          <div className="space-y-4 lg:col-span-4">
            <Link
              href="/"
              aria-label={`${global.siteName} home`}
              className="inline-flex min-h-11 items-center rounded-lg"
            >
              <Image
                src={logo.url}
                alt={logo.alternativeText || `${global.siteName} logo`}
                width={logo.width ?? 2009}
                height={logo.height ?? 344}
                unoptimized={isLocalMediaUrl(logo.url)}
                className="h-9 w-auto sm:h-10"
              />
            </Link>

            {global.tagline ? (
              <p className="text-xs font-semibold tracking-[0.14em] text-mist uppercase">
                {global.tagline}
              </p>
            ) : null}

            {global.footerSummary ? (
              <p className="max-w-sm text-sm leading-relaxed text-sand/90">
                {global.footerSummary}
              </p>
            ) : null}

            {(global.contactEmail ||
              global.contactPhone ||
              global.contactLocation) && (
              <address className="space-y-2 pt-2 text-sm not-italic text-mist">
                {global.contactEmail ? (
                  <div className="flex items-center gap-2">
                    <MailIcon className="h-4 w-4 text-teal" />
                    <a
                      href={`mailto:${global.contactEmail}`}
                      className="transition-colors hover:text-white hover:underline underline-offset-4"
                    >
                      {global.contactEmail}
                    </a>
                  </div>
                ) : null}
                {global.contactPhone ? (
                  <div>
                    <a
                      href={`tel:${global.contactPhone.replace(/\s+/g, "")}`}
                      className="transition-colors hover:text-white hover:underline underline-offset-4"
                    >
                      {global.contactPhone}
                    </a>
                  </div>
                ) : null}
                {global.contactLocation ? (
                  <div className="flex items-center gap-2">
                    <MapPinIcon className="h-4 w-4 text-teal" />
                    <span>{global.contactLocation}</span>
                  </div>
                ) : null}
              </address>
            )}

            {global.socialLinks.length > 0 ? (
              <ul
                aria-label="Social and contact links"
                className="flex flex-wrap gap-2.5 pt-2"
              >
                {global.socialLinks.map((social) => {
                  const isMailto = social.url.startsWith("mailto:");
                  return (
                    <li key={`${social.platform}-${social.url}`}>
                      <a
                        href={social.url}
                        target={isMailto ? undefined : "_blank"}
                        rel={isMailto ? undefined : "noopener noreferrer"}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#38506B] bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:border-teal hover:bg-white/10"
                      >
                        <span>{social.label}</span>
                        {!isMailto ? (
                          <ArrowUpRightIcon className="h-3.5 w-3.5 text-mist" />
                        ) : null}
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>

          {/* Dynamic CMS Footer Columns */}
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 lg:col-span-8">
            {footerColumns.map((column) => (
              <div key={column.title}>
                <h2 className="text-xs font-semibold tracking-[0.14em] text-mist uppercase">
                  {column.title}
                </h2>
                <ul className="mt-4 space-y-2">
                  {column.links.map((link) => (
                    <li key={`${link.label}-${link.url}`}>
                      <FooterNavLink link={link} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Copyright & Legal Links */}
        <div className="mt-12 flex flex-col gap-4 border-t border-[#38506B] pt-7 text-xs text-mist sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Image
              src={brandMarkDark.url}
              alt=""
              aria-hidden="true"
              width={brandMarkDark.width ?? 742}
              height={brandMarkDark.height ?? 344}
              unoptimized={isLocalMediaUrl(brandMarkDark.url)}
              className="h-3.5 w-auto shrink-0 opacity-85"
            />
            <p>{global.copyrightText}</p>
          </div>
          {global.legalLinks.length > 0 ? (
            <nav aria-label="Legal navigation">
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {global.legalLinks.map((link) => (
                  <li key={`${link.label}-${link.url}`}>
                    <FooterNavLink link={link} />
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
      </Container>
    </footer>
  );
}
