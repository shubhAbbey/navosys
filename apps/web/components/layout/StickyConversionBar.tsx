"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ButtonLink, CloseIcon } from "@/components/ui";
import { isSafeLinkUrl } from "@/lib/content/safe-rich-text";
import {
  buildCtaTrackingProps,
  shouldSuppressConversionUi,
} from "@/lib/conversion/cta-audit";
import type { CmsConversionConfig, CmsCta, CmsMedia } from "@/types/cms";

const DISMISS_STORAGE_KEY = "navosys:sticky-cta:dismissed";

export interface StickyConversionBarProps {
  config?: CmsConversionConfig | null;
  fallbackPrimaryCta?: CmsCta | null;
  fallbackSecondaryCta?: CmsCta | null;
  brandMark?: CmsMedia | null;
  /** Optional override for test environments without needing to mock scroll offsets. */
  forceVisible?: boolean;
}

/**
 * Subtle, non-obstructive Mist Blue conversion companion:
 * - Desktop: compact bottom-right floating prompt after scroll threshold.
 * - Mobile: docked bottom bar with crisp primary/secondary conversion actions.
 * Suppressed on contact/lead, legal, and careers routes and safely dismissible per session.
 */
export function StickyConversionBar({
  config,
  fallbackPrimaryCta,
  fallbackSecondaryCta,
  brandMark,
  forceVisible = false,
}: StickyConversionBarProps) {
  const markUrl = brandMark?.url || "/brand/navosys-mark.svg";
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const [scrolledPast, setScrolledPast] = useState(forceVisible);

  const stickyEnabled = config?.stickyEnabled ?? true;
  const mobileBarEnabled = config?.mobileBarEnabled ?? true;
  const dismissible = config?.dismissible ?? true;
  const scrollThresholdPx = config?.scrollThresholdPx ?? 320;

  const isSuppressed = shouldSuppressConversionUi({
    pathname,
    excludedPaths: config?.excludedPaths,
    excludedPageTypes: config?.excludedPageTypes,
  });

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // Ignore storage access restriction in restricted browsers
    }
  }, []);

  useEffect(() => {
    if (forceVisible || isSuppressed) {
      setScrolledPast(forceVisible);
      return;
    }

    if (scrollThresholdPx <= 0) {
      setScrolledPast(true);
      return;
    }

    const updateVisibility = () => {
      setScrolledPast(window.scrollY >= scrollThresholdPx);
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateVisibility);
    };
  }, [forceVisible, isSuppressed, scrollThresholdPx]);

  if (
    isSuppressed ||
    dismissed ||
    !scrolledPast ||
    (!stickyEnabled && !mobileBarEnabled)
  ) {
    return null;
  }

  const primaryCta = config?.primaryCta ?? fallbackPrimaryCta;
  const secondaryCta = config?.secondaryCta ?? fallbackSecondaryCta;

  const hasPrimary =
    Boolean(primaryCta) &&
    primaryCta?.isVisible !== false &&
    isSafeLinkUrl(primaryCta?.url);
  const hasSecondary =
    Boolean(secondaryCta) &&
    secondaryCta?.isVisible !== false &&
    isSafeLinkUrl(secondaryCta?.url);

  if (!hasPrimary && !hasSecondary) {
    return null;
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures
    }
  }

  return (
    <>
      {stickyEnabled ? (
        <aside
          role="region"
          aria-label="Quick project consultation"
          className="fixed right-5 bottom-5 z-30 hidden w-84 rounded-xl border border-border bg-surface/95 p-4 shadow-[0_18px_42px_-16px_rgba(37,59,83,0.18)] backdrop-blur-md md:block"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              {config?.eyebrow ? (
                <div className="flex items-center gap-2">
                  <Image
                    src={markUrl}
                    alt=""
                    aria-hidden="true"
                    width={brandMark?.width ?? 742}
                    height={brandMark?.height ?? 344}
                    unoptimized
                    className="h-3.5 w-auto shrink-0"
                  />
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-teal uppercase">
                    {config.eyebrow}
                  </p>
                </div>
              ) : null}
              <p className="mt-0.5 text-sm font-semibold leading-snug text-ink">
                {config?.headline || "Ready to scope your engineering roadmap?"}
              </p>
            </div>
            {dismissible ? (
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss quick consultation prompt"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-navy-muted transition-colors hover:bg-canvas hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            {hasPrimary && primaryCta ? (
              <ButtonLink
                href={primaryCta.url}
                variant={primaryCta.variant || "primary"}
                size="sm"
                className="flex-1"
                {...buildCtaTrackingProps(primaryCta, "sticky-desktop", pathname)}
              >
                {primaryCta.label}
              </ButtonLink>
            ) : null}
            {hasSecondary && secondaryCta ? (
              <ButtonLink
                href={secondaryCta.url}
                variant={secondaryCta.variant || "outline"}
                size="sm"
                className="flex-1 whitespace-nowrap"
                {...buildCtaTrackingProps(secondaryCta, "sticky-desktop", pathname)}
              >
                {secondaryCta.label}
              </ButtonLink>
            ) : null}
          </div>
        </aside>
      ) : null}

      {mobileBarEnabled ? (
        <aside
          role="region"
          aria-label="Mobile quick actions"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-3 py-2.5 shadow-[0_-8px_24px_-12px_rgba(37,59,83,0.16)] backdrop-blur-md md:hidden"
        >
          <div className="mx-auto flex max-w-lg items-center gap-2">
            {hasPrimary && primaryCta ? (
              <ButtonLink
                href={primaryCta.url}
                variant={primaryCta.variant || "primary"}
                size="sm"
                className="min-h-10 flex-1 text-xs sm:text-sm"
                {...buildCtaTrackingProps(primaryCta, "sticky-mobile", pathname)}
              >
                {primaryCta.label}
              </ButtonLink>
            ) : null}
            {hasSecondary && secondaryCta ? (
              <ButtonLink
                href={secondaryCta.url}
                variant={secondaryCta.variant || "outline"}
                size="sm"
                className="min-h-10 flex-1 text-xs sm:text-sm"
                {...buildCtaTrackingProps(secondaryCta, "sticky-mobile", pathname)}
              >
                {secondaryCta.label}
              </ButtonLink>
            ) : null}
            {dismissible ? (
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss quick action bar"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-canvas text-navy-muted transition-colors hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </aside>
      ) : null}
    </>
  );
}
