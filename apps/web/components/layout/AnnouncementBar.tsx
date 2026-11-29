"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon, CloseIcon } from "@/components/ui";
import { buildCtaTrackingProps } from "@/lib/conversion/cta-audit";
import type { CmsAnnouncement } from "@/types/cms";

export interface AnnouncementBarProps {
  announcement: CmsAnnouncement | null;
}

/**
 * Dismissible Mist Blue announcement strip rendered when enabled in Strapi Global Settings.
 */
export function AnnouncementBar({ announcement }: AnnouncementBarProps) {
  const [dismissed, setDismissed] = useState(false);

  if (!announcement?.enabled || !announcement.text || dismissed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Site announcement"
      className="border-b border-border bg-sand text-ink"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-xs sm:px-6 sm:text-sm lg:px-8">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full bg-teal"
          />
          <span>{announcement.text}</span>
          {announcement.ctaLabel && announcement.ctaUrl ? (
            <Link
              href={announcement.ctaUrl}
              className="inline-flex items-center gap-1 font-semibold text-navy underline decoration-mist underline-offset-4 transition-colors hover:text-hover-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
              {...buildCtaTrackingProps(
                { label: announcement.ctaLabel, trackingId: "announcement-cta" },
                "announcement-bar"
              )}
            >
              <span>{announcement.ctaLabel}</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </p>
        {announcement.dismissible ? (
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss announcement"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-navy-muted transition-colors hover:bg-surface/70 hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
