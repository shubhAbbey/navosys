import Image from "next/image";
import { ButtonLink, Heading, Text } from "@/components/ui";
import { isSafeLinkUrl } from "@/lib/content/safe-rich-text";
import { buildCtaTrackingProps } from "@/lib/conversion/cta-audit";
import { shouldUseUnoptimizedImage } from "@/lib/strapi/client";
import type {
  CmsCta,
  CmsMedia,
  CmsSectionBase,
  CmsSectionSurface,
} from "@/types/cms";

export function SectionHeader({
  eyebrow,
  heading,
  intro,
  surface = "ivory",
  centered = false,
}: {
  eyebrow?: string | null;
  heading?: string | null;
  intro?: string | null;
  surface?: CmsSectionSurface;
  centered?: boolean;
}) {
  if (!eyebrow && !heading && !intro) {
    return null;
  }

  const isDark = surface === "navy";
  const isMist = surface === "sand";
  const alignClass = centered ? "mx-auto max-w-3xl text-center" : "max-w-3xl";

  return (
    <div className={alignClass}>
      {eyebrow ? (
        <div
          className={`inline-flex items-center gap-2 ${
            centered ? "justify-center" : ""
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isDark ? "bg-mist" : "bg-teal"
            }`}
          />
          <Text
            variant="eyebrow"
            className={isDark ? "text-mist" : "text-navy"}
          >
            {eyebrow}
          </Text>
        </div>
      ) : null}
      {heading ? (
        <Heading
          as="h2"
          className={`${eyebrow ? "mt-2.5" : ""} ${
            isDark ? "text-white" : "text-ink"
          }`}
        >
          {heading}
        </Heading>
      ) : null}
      {intro ? (
        <Text
          variant="lead"
          className={`mt-3 ${
            isDark
              ? "text-sand/90"
              : isMist
                ? "text-slate-muted"
                : "text-navy-muted"
          }`}
        >
          {intro}
        </Text>
      ) : null}
    </div>
  );
}

function renderSingleCta(
  cta: CmsCta | null | undefined,
  surface: CmsSectionSurface,
  key: string,
  placement: string,
  context?: string
) {
  if (!cta || cta.isVisible === false || !isSafeLinkUrl(cta.url)) {
    return null;
  }

  const isDark = surface === "navy";
  const resolvedVariant =
    isDark && cta.variant === "primary"
      ? "secondary"
      : cta.variant || "primary";

  const darkOverride = isDark
    ? resolvedVariant === "outline" || resolvedVariant === "ghost"
      ? "border-white/30 bg-white/5 text-white hover:border-white hover:bg-white/15"
      : "border-transparent bg-white text-navy hover:bg-sand"
    : "";

  return (
    <ButtonLink
      key={key}
      href={cta.url}
      variant={resolvedVariant}
      className={darkOverride}
      {...buildCtaTrackingProps(cta, placement, context)}
    >
      {cta.label}
    </ButtonLink>
  );
}

export function SectionCtaPair({
  primaryCta,
  secondaryCta,
  surface = "ivory",
  centered = false,
  placement = "section-cta",
  context,
}: {
  primaryCta?: CmsCta | null;
  secondaryCta?: CmsCta | null;
  surface?: CmsSectionSurface;
  centered?: boolean;
  placement?: string;
  context?: string;
}) {
  const first = renderSingleCta(
    primaryCta,
    surface,
    "primary",
    placement,
    context
  );
  const second = renderSingleCta(
    secondaryCta,
    surface,
    "secondary",
    placement,
    context
  );

  if (!first && !second) {
    return null;
  }

  return (
    <div
      className={`mt-7 flex flex-wrap items-center gap-3.5 ${
        centered ? "justify-center" : ""
      }`.trim()}
    >
      {first}
      {second}
    </div>
  );
}

const MIST_BLUR_DATA_URL =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 10'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23F5F8FB'/%3E%3Cstop offset='100%25' stop-color='%23E2EBF3'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='16' height='10' fill='url(%23g)'/%3E%3C/svg%3E";

export function CmsMediaImage({
  media,
  altOverride,
  fallbackAlt,
  className = "h-auto w-full rounded-xl border border-border object-cover",
  priority = false,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px",
}: {
  media: CmsMedia | null | undefined;
  altOverride?: string | null;
  fallbackAlt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  if (!media?.url) {
    return null;
  }

  const alt = altOverride || media.alternativeText || fallbackAlt;
  const width = media.width ?? 1200;
  const height = media.height ?? 800;

  return (
    <Image
      src={media.url}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      quality={85}
      {...(priority
        ? { priority: true }
        : {
            loading: "lazy" as const,
            placeholder: "blur" as const,
            blurDataURL: MIST_BLUR_DATA_URL,
          })}
      unoptimized={shouldUseUnoptimizedImage(media.url)}
      className={className}
    />
  );
}

export function getSectionAnchorId(section: CmsSectionBase): string | undefined {
  const id = section.anchorId?.trim();
  return id ? id : undefined;
}
