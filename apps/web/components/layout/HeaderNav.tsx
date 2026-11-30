"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  ButtonLink,
  ChevronDownIcon,
  CloseIcon,
  MenuIcon,
  MinusIcon,
  PlusIcon,
} from "@/components/ui";
import { buildCtaTrackingProps } from "@/lib/conversion/cta-audit";
import type { CmsCta, CmsMedia, CmsNavItem } from "@/types/cms";

export interface HeaderNavProps {
  items: CmsNavItem[];
  primaryCta: CmsCta | null;
  secondaryCta: CmsCta | null;
  brandMark?: CmsMedia | null;
  siteName?: string;
}

function isNavItemActive(pathname: string | null, item: CmsNavItem): boolean {
  if (!pathname) {
    return false;
  }
  const cleanUrl = item.url.replace(/\/+$/, "") || "/";
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  if (cleanUrl === "/") {
    return cleanPath === "/";
  }
  if (cleanPath === cleanUrl || cleanPath.startsWith(`${cleanUrl}/`)) {
    return true;
  }
  return item.children.some((child) => {
    const childUrl = child.url.replace(/\/+$/, "") || "/";
    return (
      childUrl !== "/" &&
      (cleanPath === childUrl || cleanPath.startsWith(`${childUrl}/`))
    );
  });
}

function NavLinkElement({
  href,
  isExternal,
  className,
  onClick,
  ariaCurrent,
  children,
}: {
  href: string;
  isExternal: boolean;
  className: string;
  onClick?: () => void;
  ariaCurrent?: "page" | undefined;
  children: React.ReactNode;
}) {
  if (isExternal) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={onClick}
      >
        {children}
      </a>
    );
  }
  return (
    <Link
      href={href}
      aria-current={ariaCurrent}
      className={className}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}

/**
 * Accessible, keyboard-navigable desktop dropdown navigation and polished mobile drawer.
 */
export function HeaderNav({
  items,
  primaryCta,
  secondaryCta,
  brandMark,
  siteName = "NAVOSYS",
}: HeaderNavProps) {
  const markUrl = brandMark?.url || "/brand/navosys-mark.svg";
  const pathname = usePathname();
  const [openDesktopMenu, setOpenDesktopMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);
  const baseId = useId();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenDesktopMenu(null);
        setMobileOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        navContainerRef.current &&
        !navContainerRef.current.contains(event.target as Node)
      ) {
        setOpenDesktopMenu(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const mobileDrawerId = `${baseId}-mobile-drawer`;

  return (
    <div ref={navContainerRef} className="flex items-center gap-4">
      {/* Desktop Navigation */}
      <nav aria-label="Main navigation" className="hidden lg:block">
        <ul className="flex items-center gap-1">
          {items.map((item) => {
            const hasChildren = item.children.length > 0;
            const itemKey = `${item.label}-${item.url}`;
            const isOpen = openDesktopMenu === itemKey;
            const isActive = isNavItemActive(pathname, item);
            const submenuId = `${baseId}-submenu-${item.label
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")}`;

            return (
              <li key={itemKey} className="relative flex items-center">
                <NavLinkElement
                  href={item.url}
                  isExternal={item.isExternal}
                  ariaCurrent={isActive ? "page" : undefined}
                  onClick={() => setOpenDesktopMenu(null)}
                  className={`relative inline-flex min-h-10 items-center rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${
                    isActive
                      ? "text-navy after:absolute after:right-3 after:bottom-0.5 after:left-3 after:h-0.5 after:rounded-full after:bg-navy"
                      : "text-navy-muted hover:bg-canvas hover:text-navy"
                  }`}
                >
                  {item.label}
                </NavLinkElement>

                {hasChildren ? (
                  <>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={submenuId}
                      aria-label={`${item.label} submenu`}
                      onClick={() =>
                        setOpenDesktopMenu(isOpen ? null : itemKey)
                      }
                      className={`inline-flex h-8 w-7 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${
                        isOpen
                          ? "bg-sand text-navy"
                          : "text-navy-muted hover:bg-canvas hover:text-navy"
                      }`}
                    >
                      <ChevronDownIcon
                        className={`h-3.5 w-3.5 transition-transform duration-150 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isOpen ? (
                      <ul
                        id={submenuId}
                        className="absolute top-full left-0 z-50 mt-2.5 w-76 rounded-xl border border-border bg-surface p-2 shadow-[0_16px_36px_-14px_rgba(37,59,83,0.16)]"
                      >
                        {item.children.map((child) => (
                          <li key={`${child.label}-${child.url}`}>
                            <NavLinkElement
                              href={child.url}
                              isExternal={child.isExternal}
                              onClick={() => setOpenDesktopMenu(null)}
                              className="group block rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                            >
                              <span className="block text-sm font-medium text-ink transition-colors group-hover:text-navy">
                                {child.label}
                              </span>
                              {child.description ? (
                                <span className="mt-0.5 block text-xs leading-relaxed text-navy-muted">
                                  {child.description}
                                </span>
                              ) : null}
                            </NavLinkElement>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Desktop Header CTAs */}
      <div className="hidden lg:flex lg:items-center lg:gap-2.5">
        {secondaryCta && secondaryCta.isVisible !== false ? (
          <ButtonLink
            href={secondaryCta.url}
            variant={secondaryCta.variant || "secondary"}
            size="sm"
            {...buildCtaTrackingProps(secondaryCta, "header-desktop")}
          >
            {secondaryCta.label}
          </ButtonLink>
        ) : null}
        {primaryCta && primaryCta.isVisible !== false ? (
          <ButtonLink
            href={primaryCta.url}
            variant={primaryCta.variant || "primary"}
            size="sm"
            {...buildCtaTrackingProps(primaryCta, "header-desktop")}
          >
            {primaryCta.label}
          </ButtonLink>
        ) : null}
      </div>

      {/* Mobile Menu Toggle */}
      <button
        type="button"
        aria-expanded={mobileOpen}
        aria-controls={mobileDrawerId}
        aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setMobileOpen((prev) => !prev)}
        className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-navy transition-colors duration-150 hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:hidden"
      >
        {mobileOpen ? (
          <>
            <CloseIcon className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Close</span>
          </>
        ) : (
          <>
            <MenuIcon className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Menu</span>
          </>
        )}
      </button>

      {/* Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div
          id={mobileDrawerId}
          className="absolute top-full right-0 left-0 z-50 border-b border-border bg-surface shadow-[0_18px_36px_-18px_rgba(37,59,83,0.18)] lg:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="mx-auto max-w-7xl space-y-2 px-4 py-5 sm:px-6"
          >
            <div className="mb-3 flex items-center justify-between border-b border-border/70 pb-3">
              <div className="inline-flex items-center gap-2.5">
                <Image
                  src={markUrl}
                  alt={brandMark?.alternativeText || `${siteName} mark`}
                  width={brandMark?.width ?? 742}
                  height={brandMark?.height ?? 344}
                  unoptimized
                  className="h-5 w-auto shrink-0"
                />
                <span className="text-xs font-semibold tracking-[0.12em] text-navy uppercase">
                  {siteName}
                </span>
              </div>
              <span className="text-[11px] font-medium text-navy-muted">
                Navigation
              </span>
            </div>
            <ul className="space-y-1">
              {items.map((item) => {
                const hasChildren = item.children.length > 0;
                const itemKey = `${item.label}-${item.url}`;
                const isGroupOpen = openMobileGroup === itemKey;
                const isActive = isNavItemActive(pathname, item);
                const groupId = `${baseId}-mobile-group-${item.label
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")}`;

                return (
                  <li
                    key={itemKey}
                    className="border-b border-border/70 pb-1 last:border-b-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <NavLinkElement
                        href={item.url}
                        isExternal={item.isExternal}
                        ariaCurrent={isActive ? "page" : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={`flex min-h-11 flex-1 items-center rounded-lg px-2.5 text-base font-medium transition-colors hover:bg-canvas ${
                          isActive ? "bg-canvas text-navy" : "text-ink"
                        }`}
                      >
                        {item.label}
                      </NavLinkElement>
                      {hasChildren ? (
                        <button
                          type="button"
                          aria-expanded={isGroupOpen}
                          aria-controls={groupId}
                          aria-label={`Toggle ${item.label} links`}
                          onClick={() =>
                            setOpenMobileGroup(isGroupOpen ? null : itemKey)
                          }
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-navy hover:bg-canvas"
                        >
                          {isGroupOpen ? (
                            <MinusIcon className="h-4 w-4" />
                          ) : (
                            <PlusIcon className="h-4 w-4" />
                          )}
                        </button>
                      ) : null}
                    </div>

                    {hasChildren && isGroupOpen ? (
                      <ul id={groupId} className="mt-1 space-y-1 pl-4 pb-2">
                        {item.children.map((child) => (
                          <li key={`${child.label}-${child.url}`}>
                            <NavLinkElement
                              href={child.url}
                              isExternal={child.isExternal}
                              onClick={() => setMobileOpen(false)}
                              className="flex min-h-10 items-center rounded-lg px-2.5 text-sm text-navy-muted transition-colors hover:bg-canvas hover:text-navy"
                            >
                              {child.label}
                            </NavLinkElement>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-col gap-2.5 pt-4 sm:flex-row">
              {secondaryCta && secondaryCta.isVisible !== false ? (
                <ButtonLink
                  href={secondaryCta.url}
                  variant={secondaryCta.variant || "secondary"}
                  size="md"
                  className="w-full sm:flex-1"
                  onClick={() => setMobileOpen(false)}
                  {...buildCtaTrackingProps(secondaryCta, "header-mobile")}
                >
                  {secondaryCta.label}
                </ButtonLink>
              ) : null}
              {primaryCta && primaryCta.isVisible !== false ? (
                <ButtonLink
                  href={primaryCta.url}
                  variant={primaryCta.variant || "primary"}
                  size="md"
                  className="w-full sm:flex-1"
                  onClick={() => setMobileOpen(false)}
                  {...buildCtaTrackingProps(primaryCta, "header-mobile")}
                >
                  {primaryCta.label}
                </ButtonLink>
              ) : null}
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
