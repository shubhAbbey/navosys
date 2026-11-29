import {
  ButtonLink,
  Card,
  Container,
  Section,
} from "@/components/ui";
import {
  isAllowedVideoEmbedUrl,
  isSafeLinkUrl,
} from "@/lib/content/safe-rich-text";
import { buildCtaTrackingProps } from "@/lib/conversion/cta-audit";
import type {
  CtaBannerSectionData,
  FormPlaceholderSectionData,
  ImageGallerySectionData,
  VideoEmbedSectionData,
} from "@/types/cms";
import {
  CmsMediaImage,
  getSectionAnchorId,
  SectionCtaPair,
  SectionHeader,
} from "./section-utils";

export function ImageGallerySection({
  section,
}: {
  section: ImageGallerySectionData;
}) {
  const surface = section.surface ?? "ivory";
  const items = [...(section.items ?? [])]
    .filter((item) => Boolean(item.image?.url))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (items.length === 0) {
    return null;
  }

  const colClass =
    section.columns === "2"
      ? "grid-cols-1 md:grid-cols-2"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
    >
      <Container size="wide">
        <SectionHeader
          eyebrow={section.eyebrow}
          heading={section.heading}
          intro={section.intro}
          surface={surface}
        />
        <div className={`mt-8 grid gap-6 ${colClass}`}>
          {items.map((item, idx) => (
            <figure
              key={idx}
              className="space-y-2.5 rounded-xl border border-border bg-surface p-2.5 shadow-2xs"
            >
              <CmsMediaImage
                media={item.image}
                altOverride={item.altOverride}
                fallbackAlt={item.caption || section.heading}
                className="aspect-16/10 w-full rounded-lg object-cover"
              />
              {item.caption ? (
                <figcaption className="px-1.5 pb-1 text-xs text-navy-muted">
                  {item.caption}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function VideoSection({ section }: { section: VideoEmbedSectionData }) {
  const hasAllowedEmbed = isAllowedVideoEmbedUrl(section.embedUrl);
  const hasVideoFile = Boolean(section.videoFile?.url);

  if (!hasAllowedEmbed && !hasVideoFile) {
    return null;
  }

  const surface = section.surface ?? "ivory";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
    >
      <Container size="default">
        <SectionHeader
          eyebrow={section.eyebrow}
          heading={section.heading}
          intro={section.caption}
          surface={surface}
        />
        <div className="mt-8 aspect-video overflow-hidden rounded-2xl border border-border bg-navy-deep shadow-[0_18px_42px_-18px_rgba(37,59,83,0.18)]">
          {hasAllowedEmbed && section.embedUrl ? (
            <iframe
              src={section.embedUrl}
              title={section.heading}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          ) : section.videoFile?.url ? (
            <video
              controls
              preload="metadata"
              poster={section.posterImage?.url}
              className="h-full w-full"
            >
              <source src={section.videoFile.url} />
            </video>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}

export function CtaBannerSection({
  section,
}: {
  section: CtaBannerSectionData;
}) {
  const surface = section.surface ?? "navy";
  const isDark = surface === "navy";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
      data-cta-variant={section.variant ?? "banner"}
    >
      <Container size="wide">
        <div
          className={`flex flex-col items-start justify-between gap-8 rounded-2xl border p-8 sm:p-10 lg:flex-row lg:items-center ${
            isDark
              ? "border-[#38506B] bg-navy-deep/30"
              : "border-border bg-surface mist-card-elevation"
          }`}
        >
          <div className="max-w-2xl">
            <SectionHeader
              eyebrow={section.eyebrow}
              heading={section.heading}
              intro={section.body}
              surface={surface}
            />
          </div>
          <div className="shrink-0">
            <SectionCtaPair
              primaryCta={section.primaryCta}
              secondaryCta={section.secondaryCta}
              surface={surface}
              placement={
                section.variant === "footer_cta"
                  ? "end-of-page-cta"
                  : "cta-banner"
              }
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function FormPlaceholderSection({
  section,
}: {
  section: FormPlaceholderSectionData;
}) {
  const surface = section.surface ?? "sand";
  const cardSurface = surface === "navy" ? "navy" : "white";
  const route =
    section.targetRoute && isSafeLinkUrl(section.targetRoute)
      ? section.targetRoute
      : "/contact/get-quote";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
      data-form-kind={section.formKind ?? "quote"}
    >
      <Container size="narrow">
        <Card surface={cardSurface}>
          <SectionHeader
            eyebrow={section.eyebrow}
            heading={section.heading}
            intro={section.intro}
            surface={surface === "navy" ? "navy" : "ivory"}
          />
          <div className="mt-6">
            <ButtonLink
              href={route}
              variant="primary"
              {...buildCtaTrackingProps(
                {
                  label: section.ctaLabel || "Get a Quote",
                  trackingId: `form-${section.formKind ?? "quote"}`,
                },
                "form-placeholder",
                section.formKind ?? "quote"
              )}
            >
              {section.ctaLabel || "Get a Quote"}
            </ButtonLink>
          </div>
        </Card>
      </Container>
    </Section>
  );
}
