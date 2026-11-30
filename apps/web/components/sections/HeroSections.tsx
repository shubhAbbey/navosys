import Image from "next/image";
import { CheckIcon, Container, Heading, Section, Text } from "@/components/ui";
import type {
  HeroSectionData,
  ImageTextSectionData,
  SplitHeroSectionData,
} from "@/types/cms";
import {
  CmsMediaImage,
  getSectionAnchorId,
  SectionCtaPair,
} from "./section-utils";

function HeroVisualPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl border border-border bg-surface p-5 shadow-[0_18px_42px_-18px_rgba(37,59,83,0.16)] sm:p-6"
    >
      <div className="flex items-center justify-between border-b border-border pb-3 text-xs text-navy-muted">
        <div className="flex items-center gap-2">
          <Image
            src="/brand/navosys-mark.svg"
            alt=""
            width={742}
            height={344}
            unoptimized
            className="h-4 w-auto shrink-0"
          />
          <span className="font-medium text-navy">Systems Architecture</span>
        </div>
        <span className="rounded-md bg-canvas px-2 py-0.5 text-[11px] font-medium text-navy">
          Cloud · AI · Data
        </span>
      </div>
      <svg
        viewBox="0 0 420 260"
        className="mt-4 h-auto w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="16"
          y="20"
          width="388"
          height="220"
          rx="12"
          fill="#F5F8FB"
          stroke="#DFE7EE"
        />
        <rect
          x="42"
          y="46"
          width="156"
          height="68"
          rx="8"
          fill="#FFFFFF"
          stroke="#B8C8D6"
        />
        <rect
          x="222"
          y="46"
          width="156"
          height="68"
          rx="8"
          fill="#FFFFFF"
          stroke="#B8C8D6"
        />
        <rect
          x="42"
          y="146"
          width="336"
          height="66"
          rx="8"
          fill="#FFFFFF"
          stroke="#7D9BB7"
        />
        <path
          d="M120 114v32M300 114v32M198 80h24"
          stroke="#7D9BB7"
          strokeWidth="1.5"
        />
        <circle cx="64" cy="70" r="6" fill="#253B53" />
        <rect x="80" y="65" width="90" height="8" rx="4" fill="#E2EBF3" />
        <rect x="64" y="86" width="110" height="6" rx="3" fill="#DFE7EE" />
        <circle cx="244" cy="70" r="6" fill="#7D9BB7" />
        <rect x="260" y="65" width="90" height="8" rx="4" fill="#E2EBF3" />
        <rect x="244" y="86" width="110" height="6" rx="3" fill="#DFE7EE" />
        <circle cx="66" cy="179" r="7" fill="#253B53" />
        <rect x="86" y="172" width="160" height="8" rx="4" fill="#E2EBF3" />
        <rect x="86" y="188" width="240" height="6" rx="3" fill="#DFE7EE" />
      </svg>
    </div>
  );
}

export function HeroSection({
  section,
  priorityMedia = true,
}: {
  section: HeroSectionData;
  priorityMedia?: boolean;
}) {
  const surface = section.surface ?? "ivory";
  const isDark = surface === "navy";
  const isMist = surface === "sand";
  const isCentered = section.alignment === "center";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "spacious"}
      className="relative overflow-hidden"
    >
      {!isDark ? (
        <div
          aria-hidden="true"
          className="mist-hero-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_35%,transparent_80%)]"
        />
      ) : null}

      <Container size="default" className="relative mist-animate-in">
        <div
          className={
            isCentered ? "mx-auto max-w-3xl text-center" : "max-w-3xl"
          }
        >
          {section.eyebrow ? (
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 ${
                isDark
                  ? "border-white/20 bg-white/10 text-mist"
                  : "border-border bg-surface text-navy shadow-2xs"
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
                {section.eyebrow}
              </Text>
            </div>
          ) : null}
          <Heading
            as="h1"
            scale="display"
            className={`${section.eyebrow ? "mt-5" : ""} ${
              isDark ? "text-white" : "text-ink"
            }`}
          >
            {section.heading}
          </Heading>
          {section.subheading ? (
            <Text
              variant="lead"
              className={`mt-4 ${
                isDark
                  ? "text-sand/90"
                  : isMist
                    ? "text-slate-muted"
                    : "text-navy-muted"
              }`}
            >
              {section.subheading}
            </Text>
          ) : null}
          <SectionCtaPair
            primaryCta={section.primaryCta}
            secondaryCta={section.secondaryCta}
            surface={surface}
            centered={isCentered}
          />
        </div>

        {section.media?.url ? (
          <div className="mt-12 rounded-2xl border border-border bg-surface p-2.5 shadow-[0_18px_42px_-18px_rgba(37,59,83,0.16)] sm:p-3">
            <CmsMediaImage
              media={section.media}
              altOverride={section.mediaAlt}
              fallbackAlt={section.heading}
              priority={priorityMedia}
              className="h-auto w-full rounded-xl object-cover"
            />
          </div>
        ) : null}
      </Container>
    </Section>
  );
}

export function SplitHeroSection({
  section,
  priorityMedia = true,
}: {
  section: SplitHeroSectionData;
  priorityMedia?: boolean;
}) {
  const surface = section.surface ?? "ivory";
  const isDark = surface === "navy";
  const isMist = surface === "sand";
  const mediaFirst = section.mediaPosition === "left";
  const highlightList = (section.highlights ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "spacious"}
      className="relative overflow-hidden border-b border-border/70"
    >
      {!isDark ? (
        <div
          aria-hidden="true"
          className="mist-hero-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_78%)]"
        />
      ) : null}

      <Container size="wide" className="relative mist-animate-in">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div
            className={`lg:col-span-7 ${mediaFirst ? "lg:order-2" : "lg:order-1"}`}
          >
            {section.eyebrow ? (
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 ${
                  isDark
                    ? "border-white/20 bg-white/10 text-mist"
                    : "border-border bg-surface text-navy shadow-2xs"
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
                  {section.eyebrow}
                </Text>
              </div>
            ) : null}
            <Heading
              as="h1"
              scale="display"
              className={`${section.eyebrow ? "mt-5" : ""} ${
                isDark ? "text-white" : "text-ink"
              }`}
            >
              {section.heading}
            </Heading>
            {section.subheading ? (
              <Text
                variant="lead"
                className={`mt-4 max-w-2xl ${
                  isDark
                    ? "text-sand/90"
                    : isMist
                      ? "text-slate-muted"
                      : "text-navy-muted"
                }`}
              >
                {section.subheading}
              </Text>
            ) : null}
            {highlightList.length > 0 ? (
              <ul className="mt-6 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
                {highlightList.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        isDark
                          ? "border-white/20 bg-white/10 text-mist"
                          : "border-border bg-surface text-teal"
                      }`}
                    >
                      <CheckIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className={isDark ? "text-sand" : "text-ink"}>
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            <SectionCtaPair
              primaryCta={section.primaryCta}
              secondaryCta={section.secondaryCta}
              surface={surface}
            />
          </div>

          <div
            className={`lg:col-span-5 ${mediaFirst ? "lg:order-1" : "lg:order-2"}`}
          >
            {section.media?.url ? (
              <div className="rounded-2xl border border-border bg-surface p-2.5 shadow-[0_18px_42px_-18px_rgba(37,59,83,0.16)] sm:p-3">
                <CmsMediaImage
                  media={section.media}
                  altOverride={section.mediaAlt}
                  fallbackAlt={section.heading}
                  priority={priorityMedia}
                  className="h-auto w-full rounded-xl object-cover"
                />
              </div>
            ) : (
              <HeroVisualPlaceholder />
            )}
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function ImageTextSection({
  section,
}: {
  section: ImageTextSectionData;
}) {
  const surface = section.surface ?? "sand";
  const isDark = surface === "navy";
  const isMist = surface === "sand";
  const mediaFirst = section.mediaPosition === "left";

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
    >
      <Container size="wide">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div
            className={`lg:col-span-6 ${mediaFirst ? "lg:order-2" : "lg:order-1"}`}
          >
            {section.eyebrow ? (
              <div className="inline-flex items-center gap-2">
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
                  {section.eyebrow}
                </Text>
              </div>
            ) : null}
            <Heading
              as="h2"
              className={`${section.eyebrow ? "mt-2.5" : ""} ${
                isDark ? "text-white" : "text-ink"
              }`}
            >
              {section.heading}
            </Heading>
            <Text
              className={`mt-4 max-w-xl whitespace-pre-line ${
                isDark
                  ? "text-sand/90"
                  : isMist
                    ? "text-slate-muted"
                    : "text-navy-muted"
              }`}
            >
              {section.body}
            </Text>
            <SectionCtaPair primaryCta={section.cta} surface={surface} />
          </div>

          {section.media?.url ? (
            <div
              className={`lg:col-span-6 ${mediaFirst ? "lg:order-1" : "lg:order-2"}`}
            >
              <div className="rounded-2xl border border-border bg-surface p-2.5 shadow-[0_14px_34px_-18px_rgba(37,59,83,0.14)] sm:p-3">
                <CmsMediaImage
                  media={section.media}
                  altOverride={section.mediaAlt}
                  fallbackAlt={section.heading}
                  className="h-auto w-full rounded-xl object-cover"
                />
              </div>
            </div>
          ) : null}
        </div>
      </Container>
    </Section>
  );
}
