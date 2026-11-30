import Link from "next/link";
import { ArrowRightIcon, Badge, Card, Container, Heading, LazySection, Section, Text } from "@/components/ui";
import { CmsMediaImage } from "@/components/sections/section-utils";
import type { CmsIndustrySummary } from "@/types/cms";

export interface IndustriesCatalogProps {
  industries: CmsIndustrySummary[];
}

export function IndustriesCatalog({ industries }: IndustriesCatalogProps) {
  return (
    <LazySection>
      <Section
        surface="sand"
        spacing="default"
        aria-labelledby="industries-catalog-heading"
      >
      <Container size="wide">
        <Text variant="eyebrow" className="text-navy">
          Industries We Architect For
        </Text>
        <Heading as="h2" id="industries-catalog-heading" className="mt-2 text-ink">
          Sector Capability Blueprints
        </Heading>
        <Text className="mt-3 max-w-2xl text-slate-muted">
          Review technical challenges, architecture patterns, and security
          considerations tailored by operating sector.
        </Text>

        {industries.length === 0 ? (
          <Card surface="white" className="mt-8">
            <Text variant="muted">
              No published industries available right now. Check Strapi Admin or
              re-run verification after CMS seeding.
            </Text>
          </Card>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {industries.map((industry) => (
              <Card
                key={industry.slug}
                surface="white"
                interactive
                className="group flex flex-col justify-between"
              >
                <div>
                  {industry.featuredImage?.url ? (
                    <div className="mb-5 overflow-hidden rounded-lg border border-border/70 bg-canvas">
                      <CmsMediaImage
                        media={industry.featuredImage}
                        altOverride={industry.featuredImageAlt}
                        fallbackAlt={industry.title}
                        className="aspect-16/10 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">Capability Blueprint</Badge>
                    {industry.isFeatured ? (
                      <Badge variant="teal">Highlighted</Badge>
                    ) : null}
                  </div>

                  <Heading as="h3" className="mt-3.5 text-ink">
                    {industry.title}
                  </Heading>
                  <Text variant="muted" className="mt-2 text-sm">
                    {industry.summary}
                  </Text>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <Link
                    href={industry.fullPath}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy transition-colors hover:text-hover-accent"
                  >
                    <span>Explore sector</span>
                    <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href={`/contact/get-quote?industry=${encodeURIComponent(industry.slug)}`}
                    className="text-xs font-medium text-navy-muted underline underline-offset-4 transition-colors hover:text-navy"
                  >
                    Discuss scope
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Container>
      </Section>
    </LazySection>
  );
}
