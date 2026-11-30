"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRightIcon, Badge, Card, Container, Heading, LazySection, Section, Text } from "@/components/ui";
import { CmsMediaImage } from "@/components/sections/section-utils";
import type { CmsCaseStudySummary } from "@/types/cms";

export interface CaseStudiesCatalogProps {
  caseStudies: CmsCaseStudySummary[];
}

export function CaseStudiesCatalog({ caseStudies }: CaseStudiesCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          caseStudies
            .map((item) => item.categoryLabel)
            .filter((label) => Boolean(label))
        )
      ),
    [caseStudies]
  );

  const visibleStudies =
    selectedCategory === "all"
      ? caseStudies
      : caseStudies.filter((item) => item.categoryLabel === selectedCategory);

  return (
    <Section
      surface="sand"
      spacing="default"
      aria-labelledby="case-studies-catalog-heading"
    >
      <Container size="wide">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <Text variant="eyebrow" className="text-navy">
              Portfolio & Blueprints
            </Text>
            <Heading as="h2" id="case-studies-catalog-heading" className="mt-2 text-ink">
              Reference Architecture Case Studies
            </Heading>
          </div>

          {categories.length > 1 ? (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter case studies by practice category"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
                className={`min-h-10 rounded-lg border px-4 py-2 text-xs font-semibold transition-all duration-150 ${
                  selectedCategory === "all"
                    ? "border-navy bg-navy text-white shadow-2xs"
                    : "border-border bg-surface text-navy-muted hover:border-teal hover:text-navy"
                }`}
              >
                All ({caseStudies.length})
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-10 rounded-lg border px-4 py-2 text-xs font-semibold transition-all duration-150 ${
                    selectedCategory === category
                      ? "border-navy bg-navy text-white shadow-2xs"
                      : "border-border bg-surface text-navy-muted hover:border-teal hover:text-navy"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {visibleStudies.length === 0 ? (
          <Card surface="white" className="mt-8">
            <Text variant="muted">
              No case studies match this filter yet.
            </Text>
          </Card>
        ) : (
          <LazySection>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleStudies.map((study) => (
              <Card
                key={study.slug}
                surface="white"
                interactive
                className="group flex flex-col justify-between"
              >
                <div>
                  {study.featuredImage?.url ? (
                    <div className="mb-5 overflow-hidden rounded-lg border border-border/70 bg-canvas">
                      <CmsMediaImage
                        media={study.featuredImage}
                        altOverride={study.featuredImageAlt}
                        fallbackAlt={study.title}
                        className="aspect-16/10 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{study.categoryLabel}</Badge>
                    {study.isConceptual ? (
                      <Badge variant="gold">Conceptual Example</Badge>
                    ) : null}
                  </div>

                  <Heading as="h3" className="mt-3.5 text-ink">
                    {study.title}
                  </Heading>
                  <Text variant="muted" className="mt-2 text-sm">
                    {study.summary}
                  </Text>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <Link
                    href={study.fullPath}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy transition-colors hover:text-hover-accent"
                  >
                    <span>Read case study</span>
                    <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href={`/contact/get-quote?caseStudy=${encodeURIComponent(study.slug)}`}
                    className="text-xs font-medium text-navy-muted underline underline-offset-4 transition-colors hover:text-navy"
                  >
                    Request similar scope
                  </Link>
                </div>
              </Card>
            ))}
            </div>
          </LazySection>
        )}
      </Container>
    </Section>
  );
}
