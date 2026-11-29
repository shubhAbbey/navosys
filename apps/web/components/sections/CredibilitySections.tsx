import { Card, Container, Section, Text } from "@/components/ui";
import { isSafeLinkUrl } from "@/lib/content/safe-rich-text";
import type {
  LogoGridSectionData,
  QuoteBlockSectionData,
  StatsSectionData,
  TeamGridSectionData,
  TestimonialsSectionData,
} from "@/types/cms";
import {
  CmsMediaImage,
  getSectionAnchorId,
  SectionHeader,
} from "./section-utils";

/**
 * Renders only explicitly verified metrics (never fabricated/placeholder stats).
 */
export function StatsSection({ section }: { section: StatsSectionData }) {
  const verifiedItems = (section.items ?? [])
    .filter((item) => item.isVerified === true)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (verifiedItems.length === 0) {
    return null;
  }

  const surface = section.surface ?? "sand";
  const isDark = surface === "navy";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "compact"}
    >
      <Container size="wide">
        <SectionHeader
          eyebrow={section.eyebrow}
          heading={section.heading}
          intro={section.intro}
          surface={surface}
        />

        <dl className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {verifiedItems.map((item, idx) => (
            <div
              key={`${item.label}-${idx}`}
              className={`rounded-xl border p-6 ${
                isDark
                  ? "border-[#38506B] bg-navy-deep/40"
                  : "border-border bg-surface mist-card-elevation"
              }`}
            >
              <dt
                className={`text-sm font-medium ${
                  isDark ? "text-mist" : "text-navy-muted"
                }`}
              >
                {item.label}
              </dt>
              <dd
                className={`mt-2 font-[family-name:var(--navosys-font-display)] text-3xl font-bold tracking-tight ${
                  isDark ? "text-white" : "text-navy"
                }`}
              >
                {item.value}
              </dd>
              {item.context ? (
                <p
                  className={`mt-2 text-xs ${
                    isDark ? "text-sand/80" : "text-navy-muted"
                  }`}
                >
                  {item.context}
                </p>
              ) : null}
            </div>
          ))}
        </dl>
      </Container>
    </Section>
  );
}

export function QuoteBlockSection({
  section,
}: {
  section: QuoteBlockSectionData;
}) {
  if (section.variant === "testimonial" && section.isVerified !== true) {
    return null;
  }

  const surface = section.surface ?? "sand";
  const isDark = surface === "navy";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "compact"}
    >
      <Container size="narrow">
        <figure
          className={`rounded-xl border border-l-4 p-6 sm:p-8 ${
            isDark
              ? "border-[#38506B] border-l-mist bg-navy-deep/30"
              : "border-border border-l-teal bg-surface mist-card-elevation"
          }`}
        >
          <blockquote
            className={`text-xl leading-relaxed font-medium sm:text-2xl ${
              isDark ? "text-white" : "text-ink"
            }`}
          >
            “{section.quote}”
          </blockquote>
          {section.attribution ? (
            <figcaption
              className={`mt-4 text-sm ${
                isDark ? "text-mist" : "text-navy-muted"
              }`}
            >
              <span className={`font-semibold ${isDark ? "text-white" : "text-ink"}`}>
                {section.attribution}
              </span>
              {section.role ? <span> — {section.role}</span> : null}
            </figcaption>
          ) : null}
        </figure>
      </Container>
    </Section>
  );
}

/**
 * Renders only explicitly verified testimonials.
 */
export function TestimonialsSection({
  section,
}: {
  section: TestimonialsSectionData;
}) {
  const verified = (section.items ?? [])
    .filter((item) => item.isVerified === true)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (verified.length === 0) {
    return null;
  }

  const surface = section.surface ?? "sand";
  const isDark = surface === "navy";
  const cardSurface = isDark ? "navy" : "white";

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
          surface={surface}
        />
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {verified.map((item, idx) => (
            <Card key={`${item.authorName ?? "quote"}-${idx}`} surface={cardSurface}>
              <blockquote className="text-base leading-relaxed">
                “{item.quote}”
              </blockquote>
              {item.authorName || item.organization ? (
                <Text variant="muted" className="mt-4 text-xs font-medium">
                  {[item.authorName, item.authorRole, item.organization]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              ) : null}
            </Card>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/**
 * Renders only approved partner/technology logos.
 */
export function LogoGridSection({ section }: { section: LogoGridSectionData }) {
  const approved = (section.items ?? [])
    .filter((item) => item.isApproved === true)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (approved.length === 0) {
    return null;
  }

  const surface = section.surface ?? "ivory";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "compact"}
    >
      <Container size="wide">
        <SectionHeader
          eyebrow={section.eyebrow}
          heading={section.heading}
          surface={surface}
        />
        <ul className="mt-8 grid grid-cols-2 items-center gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {approved.map((item, idx) => {
            const content = item.logo?.url ? (
              <CmsMediaImage
                media={item.logo}
                altOverride={item.altText}
                fallbackAlt={item.name}
                className="mx-auto max-h-10 w-auto object-contain"
              />
            ) : (
              <span className="text-sm font-semibold text-navy">{item.name}</span>
            );

            return (
              <li
                key={`${item.name}-${idx}`}
                className="flex min-h-16 items-center justify-center rounded-xl border border-border bg-surface p-4 shadow-2xs transition-colors hover:border-teal"
              >
                {item.url && isSafeLinkUrl(item.url) ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center"
                  >
                    {content}
                  </a>
                ) : (
                  content
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}

/**
 * Renders only approved team records (no fabricated team portrayal).
 */
export function TeamGridSection({ section }: { section: TeamGridSectionData }) {
  const approved = (section.members ?? [])
    .filter((member) => member.isApproved === true)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (approved.length === 0) {
    return null;
  }

  const surface = section.surface ?? "ivory";
  const cardSurface = surface === "navy" ? "navy" : "white";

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
          surface={surface}
        />
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {approved.map((member, idx) => (
            <Card key={`${member.name}-${idx}`} surface={cardSurface}>
              <Text className="font-semibold text-ink">{member.name}</Text>
              <Text variant="muted" className="mt-1 text-sm">
                {member.role}
              </Text>
              {member.bio ? (
                <Text variant="muted" className="mt-3 text-sm">
                  {member.bio}
                </Text>
              ) : null}
            </Card>
          ))}
        </div>
      </Container>
    </Section>
  );
}
