"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRightIcon,
  Badge,
  Card,
  Container,
  Heading,
  LazySection,
  Section,
  Text,
} from "@/components/ui";
import { CmsMediaImage } from "@/components/sections/section-utils";
import { resolveServiceHeroVisual } from "@/lib/media/service-visuals";
import {
  SERVICE_PILLAR_META,
  type CmsServiceSummary,
  type ServicePillar,
} from "@/types/cms";

export interface ServicesCatalogProps {
  services: CmsServiceSummary[];
}

function getPillarLabel(pillar: ServicePillar): string {
  return (
    SERVICE_PILLAR_META.find((item) => item.key === pillar)?.label ?? pillar
  );
}

function ServiceCard({
  service,
  cardSurface = "white",
}: {
  service: CmsServiceSummary;
  cardSurface?: "white" | "ivory" | "sand";
}) {
  const heroVisual = resolveServiceHeroVisual(service);

  return (
    <Card
      surface={cardSurface}
      interactive
      className="group flex flex-col justify-between"
    >
      <div>
        <div className="mb-5 overflow-hidden rounded-lg border border-border/70 bg-canvas">
          <CmsMediaImage
            media={heroVisual.media}
            altOverride={heroVisual.alt}
            fallbackAlt={service.title}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="aspect-16/10 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{getPillarLabel(service.pillar)}</Badge>
          {service.isFeatured ? <Badge variant="teal">Featured</Badge> : null}
        </div>

        <Heading as="h3" className="mt-3.5 text-ink">
          {service.title}
        </Heading>
        <Text variant="muted" className="mt-2 text-sm">
          {service.summary}
        </Text>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <Link
          href={service.fullPath}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy transition-colors hover:text-hover-accent"
        >
          <span>Explore service</span>
          <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </Link>
        <Link
          href={`/contact/get-quote?service=${encodeURIComponent(service.slug)}`}
          className="text-xs font-medium text-navy-muted underline underline-offset-4 transition-colors hover:text-navy"
        >
          Get a Quote
        </Link>
      </div>
    </Card>
  );
}

/**
 * Dynamic CMS-driven service catalog supporting featured highlights and pillar filtering.
 */
export function ServicesCatalog({ services }: ServicesCatalogProps) {
  const [selectedPillar, setSelectedPillar] = useState<"all" | ServicePillar>(
    "all"
  );

  const featuredServices = services.filter((service) => service.isFeatured);
  const filteredServices =
    selectedPillar === "all"
      ? services
      : services.filter((service) => service.pillar === selectedPillar);

  return (
    <>
      {featuredServices.length > 0 ? (
        <LazySection>
          <Section surface="sand" spacing="default" aria-labelledby="featured-services-heading">
            <Container size="wide">
              <Text variant="eyebrow" className="text-navy">
                Highlighted Capabilities
              </Text>
              <Heading as="h2" id="featured-services-heading" className="mt-2 text-ink">
                Featured Services
              </Heading>
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {featuredServices.map((service) => (
                  <ServiceCard
                    key={`featured-${service.slug}`}
                    service={service}
                    cardSurface="white"
                  />
                ))}
              </div>
            </Container>
          </Section>
        </LazySection>
      ) : null}

      <LazySection>
        <Section surface="ivory" spacing="default" aria-labelledby="all-services-heading">
        <Container size="wide">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <Text variant="eyebrow" className="text-navy">
                By Pillar
              </Text>
              <Heading as="h2" id="all-services-heading" className="mt-2 text-ink">
                All Services
              </Heading>
            </div>

            <div
              role="group"
              aria-label="Filter services by pillar"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                aria-pressed={selectedPillar === "all"}
                onClick={() => setSelectedPillar("all")}
                className={`min-h-10 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-150 ${
                  selectedPillar === "all"
                    ? "border-navy bg-navy text-white shadow-2xs"
                    : "border-border bg-surface text-navy-muted hover:border-teal hover:text-navy"
                }`}
              >
                All Pillars ({services.length})
              </button>

              {SERVICE_PILLAR_META.map((pillar) => {
                const count = services.filter(
                  (service) => service.pillar === pillar.key
                ).length;
                const isSelected = selectedPillar === pillar.key;

                return (
                  <button
                    key={pillar.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedPillar(pillar.key)}
                    className={`min-h-10 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-150 ${
                      isSelected
                        ? "border-navy bg-navy text-white shadow-2xs"
                        : "border-border bg-surface text-navy-muted hover:border-teal hover:text-navy"
                    }`}
                  >
                    {pillar.shortLabel} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredServices.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredServices.map((service) => (
                <ServiceCard
                  key={service.slug}
                  service={service}
                  cardSurface="white"
                />
              ))}
            </div>
          ) : (
            <Card surface="white" className="mt-8">
              <Text variant="muted">
                No published services match this pillar yet. Publish service
                records in Strapi to populate this category automatically.
              </Text>
            </Card>
          )}
        </Container>
        </Section>
      </LazySection>
    </>
  );
}
