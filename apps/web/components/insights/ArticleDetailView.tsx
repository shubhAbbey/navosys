import Link from "next/link";
import { CtaBannerSection, SectionRenderer } from "@/components/sections";
import { CmsMediaImage } from "@/components/sections/section-utils";
import { Breadcrumbs } from "@/components/seo";
import { Badge, ButtonLink, Card, Container, Heading, LazySection, Section, Text } from "@/components/ui";
import { parseSafeRichText } from "@/lib/content/safe-rich-text";
import { buildCtaTrackingProps } from "@/lib/conversion/cta-audit";
import type { BreadcrumbItem, CmsArticle } from "@/types/cms";

export interface ArticleDetailViewProps {
  article: CmsArticle;
}

export function ArticleDetailView({ article }: ArticleDetailViewProps) {
  const breadcrumbs: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Insights", href: "/insights" },
    { label: article.title, href: article.fullPath },
  ];

  const primaryCta = article.primaryCta ?? {
    label: "Book a Consultation",
    url: "/contact/book-consultation",
    variant: "primary" as const,
    isVisible: true,
  };

  const secondaryCta = article.secondaryCta ?? {
    label: "Get a Quote",
    url: "/contact/get-quote",
    variant: "outline" as const,
    isVisible: true,
  };

  const blocks = parseSafeRichText(article.content);

  return (
    <>
      <Section surface="ivory" spacing="spacious" className="relative overflow-hidden border-b border-border/70">
        <div
          aria-hidden="true"
          className="mist-hero-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_78%)]"
        />
        <Container size="wide" className="relative">
          <Breadcrumbs items={breadcrumbs} />

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className={article.featuredImage?.url ? "lg:col-span-7" : "lg:col-span-9"}>
              <div className="flex flex-wrap items-center gap-2">
                {article.category ? (
                  <Link href={`/insights?category=${encodeURIComponent(article.category.slug)}`}>
                    <Badge variant="gold">{article.category.name}</Badge>
                  </Link>
                ) : null}
                {article.tags.map((t) => (
                  <Link
                    key={t.slug}
                    href={`/insights?tag=${encodeURIComponent(t.slug)}`}
                  >
                    <Badge variant="neutral">#{t.name}</Badge>
                  </Link>
                ))}
              </div>

              <Heading as="h1" scale="display" className="mt-4 text-ink">
                {article.title}
              </Heading>
              <Text variant="lead" className="mt-4 text-navy-muted">
                {article.excerpt}
              </Text>

              <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-navy-muted">
                <span>
                  By{" "}
                  <strong className="font-semibold text-navy">
                    {article.author?.name ?? "NAVOSYS Engineering Editorial"}
                  </strong>
                  {article.author?.roleTitle
                    ? ` · ${article.author.roleTitle}`
                    : ""}
                </span>
                {article.publishedDate ? (
                  <time dateTime={article.publishedDate}>
                    {article.publishedDate}
                  </time>
                ) : null}
                <span>{article.readingTimeMinutes} min read</span>
              </div>

              <div className="mt-7 flex flex-wrap gap-3.5">
                {primaryCta.isVisible !== false ? (
                  <ButtonLink
                    href={primaryCta.url}
                    variant={primaryCta.variant || "primary"}
                    {...buildCtaTrackingProps(primaryCta, "article-hero", article.slug)}
                  >
                    {primaryCta.label}
                  </ButtonLink>
                ) : null}
                {secondaryCta.isVisible !== false ? (
                  <ButtonLink
                    href={secondaryCta.url}
                    variant={secondaryCta.variant || "secondary"}
                    {...buildCtaTrackingProps(secondaryCta, "article-hero", article.slug)}
                  >
                    {secondaryCta.label}
                  </ButtonLink>
                ) : null}
              </div>
            </div>

            {article.featuredImage?.url ? (
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-border bg-surface p-2.5 shadow-[0_18px_42px_-18px_rgba(37,59,83,0.16)] sm:p-3">
                  <CmsMediaImage
                    media={article.featuredImage}
                    altOverride={article.featuredImageAlt}
                    fallbackAlt={article.title}
                    priority
                    className="aspect-4/3 w-full rounded-xl object-cover"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </Container>
      </Section>

      <Section surface="sand" spacing="default" aria-label="Article body">
        <Container size="default">
          <article className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-2xs sm:p-10">
            {blocks.map((block, index) => {
              if (block.type === "heading") {
                return (
                  <Heading
                    key={index}
                    as={block.level === 2 ? "h2" : "h3"}
                    className="pt-3"
                  >
                    {block.text}
                  </Heading>
                );
              }
              if (block.type === "list") {
                return (
                  <ul
                    key={index}
                    className="list-disc space-y-2 pl-6 text-navy-muted"
                  >
                    {block.items.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                );
              }
              return (
                <Text key={index} className="leading-relaxed text-navy-muted">
                  {block.text}
                </Text>
              );
            })}
          </article>
        </Container>
      </Section>

      {article.sections && article.sections.length > 0 ? (
        <SectionRenderer sections={article.sections} eagerFirst={false} />
      ) : null}

      {(article.relatedArticles.length > 0 ||
        article.relatedServices.length > 0) && (
        <LazySection>
          <Section surface="ivory" spacing="default" aria-labelledby="article-related-heading">
          <Container size="wide">
            <Text variant="eyebrow" className="text-navy">
              Continue Exploring
            </Text>
            <Heading as="h2" id="article-related-heading" className="mt-2 text-ink">
              Related Articles & Services
            </Heading>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {article.relatedArticles.map((rel) => (
                <Card
                  key={`art-${rel.slug}`}
                  surface="white"
                  interactive
                  className="flex flex-col justify-between"
                >
                  <div>
                    <Badge variant="gold">Article</Badge>
                    <Heading as="h3" className="mt-3 text-ink">
                      {rel.title}
                    </Heading>
                    <Text variant="muted" className="mt-2 text-sm">
                      {rel.excerpt}
                    </Text>
                  </div>
                  <div className="mt-4 border-t border-border pt-3">
                    <Link
                      href={rel.fullPath}
                      className="text-sm font-semibold text-navy underline underline-offset-4 transition-colors hover:text-hover-accent"
                    >
                      Read article
                    </Link>
                  </div>
                </Card>
              ))}
              {article.relatedServices.map((svc) => (
                <Card
                  key={`svc-${svc.slug}`}
                  surface="white"
                  interactive
                  className="flex flex-col justify-between"
                >
                  <div>
                    <Badge variant="neutral">Service</Badge>
                    <Heading as="h3" className="mt-3 text-ink">
                      {svc.title}
                    </Heading>
                    <Text variant="muted" className="mt-2 text-sm">
                      {svc.summary}
                    </Text>
                  </div>
                  <div className="mt-4 border-t border-border pt-3">
                    <Link
                      href={svc.fullPath}
                      className="text-sm font-semibold text-navy underline underline-offset-4 transition-colors hover:text-hover-accent"
                    >
                      Explore service
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </Container>
          </Section>
        </LazySection>
      )}

      <LazySection>
        <CtaBannerSection
          section={{
            __component: "sections.cta-banner",
            eyebrow: "Put Guidance Into Practice",
            heading: "Discuss Your Next Engineering Initiative With NAVOSYS",
            body: "Schedule a consultation or request a structured technical assessment.",
            primaryCta,
            secondaryCta,
            surface: "navy",
            spacing: "default",
          }}
        />
      </LazySection>
    </>
  );
}
