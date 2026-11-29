import Link from "next/link";
import {
  ArrowRightIcon,
  Badge,
  CapabilityIcon,
  Card,
  Container,
  Heading,
  Section,
  Text,
} from "@/components/ui";
import { isSafeLinkUrl, parseSafeRichText } from "@/lib/content/safe-rich-text";
import type {
  CardGridSectionData,
  ComparisonTableSectionData,
  ProcessStepsSectionData,
  RichTextSectionData,
} from "@/types/cms";
import {
  getSectionAnchorId,
  SectionCtaPair,
  SectionHeader,
} from "./section-utils";

export function RichTextSection({ section }: { section: RichTextSectionData }) {
  const surface = section.surface ?? "ivory";
  const isDark = surface === "navy";
  const isMist = surface === "sand";
  const blocks = parseSafeRichText(section.content);

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
    >
      <Container size={section.maxWidth === "default" ? "default" : "narrow"}>
        <SectionHeader
          eyebrow={section.eyebrow}
          heading={section.heading}
          surface={surface}
        />
        <div
          className={`space-y-4 ${section.heading ? "mt-6" : ""} ${
            !isDark
              ? "rounded-xl border border-border bg-surface p-6 shadow-2xs sm:p-8"
              : ""
          }`.trim()}
        >
          {blocks.map((block, index) => {
            if (block.type === "heading") {
              return (
                <Heading
                  key={index}
                  as={block.level === 2 ? "h2" : "h3"}
                  className={`pt-2 ${isDark ? "text-white" : "text-ink"}`}
                >
                  {block.text}
                </Heading>
              );
            }
            if (block.type === "list") {
              return (
                <ul
                  key={index}
                  className={`list-disc space-y-2 pl-5 ${
                    isDark
                      ? "text-sand/90"
                      : isMist
                        ? "text-slate-muted"
                        : "text-navy-muted"
                  }`}
                >
                  {block.items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              );
            }
            return (
              <Text
                key={index}
                className={
                  isDark
                    ? "text-sand/90"
                    : isMist
                      ? "text-slate-muted"
                      : "text-navy-muted"
                }
              >
                {block.text}
              </Text>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}

const GRID_COLUMN_CLASSES = {
  "2": "grid-cols-1 md:grid-cols-2",
  "3": "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  "4": "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
} as const;

export function CardGridSection({ section }: { section: CardGridSectionData }) {
  const surface = section.surface ?? "ivory";
  const isDark = surface === "navy";
  const cardSurface = isDark ? "navy" : "white";
  const items = [...(section.items ?? [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  const cols = GRID_COLUMN_CLASSES[section.columns ?? "3"];

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
      data-grid-kind={section.gridKind ?? "features"}
    >
      <Container size="wide">
        <SectionHeader
          eyebrow={section.eyebrow}
          heading={section.heading}
          intro={section.intro}
          surface={surface}
        />

        {items.length > 0 ? (
          <div className={`mt-10 grid gap-6 ${cols}`}>
            {items.map((item, idx) => (
              <Card
                key={`${item.title}-${idx}`}
                surface={cardSurface}
                interactive={Boolean(item.href)}
                className="group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                        isDark
                          ? "border-[#38506B] bg-white/10 text-mist"
                          : "border-border bg-canvas text-navy"
                      }`}
                    >
                      <CapabilityIcon
                        hint={`${item.eyebrow ?? ""} ${item.title} ${section.heading ?? ""}`}
                        className="h-5 w-5"
                      />
                    </span>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {item.eyebrow ? (
                        <Text
                          variant="eyebrow"
                          className={isDark ? "text-mist" : "text-teal"}
                        >
                          {item.eyebrow}
                        </Text>
                      ) : null}
                      {item.badge ? (
                        <Badge variant={isDark ? "navy" : "neutral"}>
                          {item.badge}
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <Heading
                    as="h3"
                    className={`mt-5 ${isDark ? "text-white" : "text-ink"}`}
                  >
                    {item.title}
                  </Heading>
                  {item.description ? (
                    <Text
                      variant={isDark ? "body" : "muted"}
                      className={`mt-2.5 text-sm ${isDark ? "text-sand/90" : ""}`}
                    >
                      {item.description}
                    </Text>
                  ) : null}
                </div>

                {item.href && isSafeLinkUrl(item.href) ? (
                  <div className="mt-6 border-t border-border/70 pt-4">
                    <Link
                      href={item.href}
                      className={`inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                        isDark
                          ? "text-mist hover:text-white"
                          : "text-navy hover:text-hover-accent"
                      }`}
                    >
                      <span>{item.ctaLabel || "Learn more"}</span>
                      <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        ) : null}

        <SectionCtaPair primaryCta={section.cta} surface={surface} />
      </Container>
    </Section>
  );
}

export function ProcessStepsSection({
  section,
}: {
  section: ProcessStepsSectionData;
}) {
  const surface = section.surface ?? "ivory";
  const isDark = surface === "navy";
  const isTimeline = section.layout === "timeline";
  const steps = [...(section.steps ?? [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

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

        {steps.length > 0 ? (
          <ol
            className={
              isTimeline
                ? "mt-10 space-y-5 border-l-2 border-mist pl-6"
                : "mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            }
          >
            {steps.map((step, idx) => (
              <li
                key={`${step.title}-${idx}`}
                className={`flex flex-col justify-between rounded-xl border p-6 ${
                  isDark
                    ? "border-[#38506B] bg-navy-deep/40"
                    : "border-border bg-surface mist-card-elevation"
                }`}
              >
                <div>
                  <span
                    className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold tracking-wider uppercase ${
                      isDark
                        ? "bg-white/10 text-mist"
                        : "bg-sand text-navy"
                    }`}
                  >
                    {step.stepNumber || `Step ${String(idx + 1).padStart(2, "0")}`}
                  </span>
                  <Heading
                    as="h3"
                    className={`mt-3.5 ${isDark ? "text-white" : "text-ink"}`}
                  >
                    {step.title}
                  </Heading>
                  {step.description ? (
                    <Text
                      className={`mt-2 text-sm ${
                        isDark ? "text-sand/90" : "text-navy-muted"
                      }`}
                    >
                      {step.description}
                    </Text>
                  ) : null}
                </div>
                {step.deliverable ? (
                  <p
                    className={`mt-5 border-t pt-3 text-xs font-medium ${
                      isDark
                        ? "border-[#38506B] text-mist"
                        : "border-border text-navy"
                    }`}
                  >
                    Deliverable: {step.deliverable}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        ) : null}
      </Container>
    </Section>
  );
}

export function ComparisonTableSection({
  section,
}: {
  section: ComparisonTableSectionData;
}) {
  const surface = section.surface ?? "ivory";
  const isDark = surface === "navy";
  const rows = [...(section.rows ?? [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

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
          intro={section.intro}
          surface={surface}
        />

        <div
          className={`mt-8 overflow-x-auto rounded-xl border ${
            isDark
              ? "border-[#38506B] bg-navy-deep/30"
              : "border-border bg-surface mist-card-elevation"
          }`}
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead
              className={
                isDark
                  ? "bg-navy-deep text-white"
                  : "border-b border-border bg-sand/75 text-navy"
              }
            >
              <tr>
                <th scope="col" className="px-5 py-4 font-semibold">
                  Capability
                </th>
                <th scope="col" className="px-5 py-4 font-semibold">
                  {section.primaryColumnLabel}
                </th>
                <th scope="col" className="px-5 py-4 font-semibold">
                  {section.secondaryColumnLabel}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row, idx) => (
                <tr
                  key={`${row.feature}-${idx}`}
                  className={
                    row.highlight
                      ? isDark
                        ? "bg-white/5"
                        : "bg-canvas"
                      : ""
                  }
                >
                  <th
                    scope="row"
                    className={`px-5 py-4 font-medium ${
                      isDark ? "text-white" : "text-ink"
                    }`}
                  >
                    {row.feature}
                  </th>
                  <td
                    className={`px-5 py-4 ${
                      isDark ? "text-sand/90" : "text-navy-muted"
                    }`}
                  >
                    {row.primaryValue}
                  </td>
                  <td
                    className={`px-5 py-4 ${
                      isDark ? "text-sand/90" : "text-navy-muted"
                    }`}
                  >
                    {row.secondaryValue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Container>
    </Section>
  );
}
