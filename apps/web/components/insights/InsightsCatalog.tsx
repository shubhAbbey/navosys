import Link from "next/link";
import {
  ArrowRightIcon,
  Badge,
  Button,
  Card,
  ClockIcon,
  Container,
  Heading,
  LazySection,
  SearchIcon,
  Section,
  Text,
} from "@/components/ui";
import { Input } from "@/components/ui/FormField";
import { CmsMediaImage } from "@/components/sections/section-utils";
import type { CmsArticleSummary, CmsCategory, CmsTag } from "@/types/cms";

export interface InsightsCatalogProps {
  articles: CmsArticleSummary[];
  categories: CmsCategory[];
  tags: CmsTag[];
  activeFilters: {
    q?: string;
    category?: string;
    tag?: string;
  };
  pagination: {
    page: number;
    pageSize: number;
    pageCount: number;
    total: number;
  };
}

function buildInsightsHref(params: {
  q?: string;
  category?: string;
  tag?: string;
  page?: number;
}): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.category) sp.set("category", params.category);
  if (params.tag) sp.set("tag", params.tag);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/insights?${qs}` : "/insights";
}

export function InsightsCatalog({
  articles,
  categories,
  tags,
  activeFilters,
  pagination,
}: InsightsCatalogProps) {
  const hasFilters = Boolean(
    activeFilters.q || activeFilters.category || activeFilters.tag
  );

  return (
    <Section
      surface="sand"
      spacing="default"
      aria-labelledby="insights-catalog-heading"
    >
      <Container size="wide">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Text variant="eyebrow" className="text-navy">
              Published Engineering Articles
            </Text>
            <Heading as="h2" id="insights-catalog-heading" className="mt-2 text-ink">
              {pagination.total} Technical{" "}
              {pagination.total === 1 ? "Article" : "Articles"}
            </Heading>
          </div>

          <form
            method="get"
            action="/insights"
            role="search"
            aria-label="Search insights articles"
            className="flex w-full max-w-md items-center gap-2"
          >
            {activeFilters.category ? (
              <input
                type="hidden"
                name="category"
                value={activeFilters.category}
              />
            ) : null}
            {activeFilters.tag ? (
              <input type="hidden" name="tag" value={activeFilters.tag} />
            ) : null}
            <label htmlFor="insights-search-input" className="sr-only">
              Search insights articles
            </label>
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-navy-muted" />
              <Input
                id="insights-search-input"
                name="q"
                type="search"
                defaultValue={activeFilters.q ?? ""}
                placeholder="Search articles, cloud, automation..."
                className="pl-10"
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              Search
            </Button>
          </form>
        </div>

        {/* Categories */}
        {categories.length > 0 ? (
          <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Filter by category">
            <Link
              href={buildInsightsHref({ q: activeFilters.q, tag: activeFilters.tag })}
              className={`min-h-9 inline-flex items-center rounded-lg border px-4 py-1.5 text-xs font-semibold transition-all duration-150 ${
                !activeFilters.category
                  ? "border-navy bg-navy text-white shadow-2xs"
                  : "border-border bg-surface text-navy-muted hover:border-teal hover:text-navy"
              }`}
            >
              All Topics
            </Link>
            {categories.map((cat) => {
              const active = activeFilters.category === cat.slug;
              return (
                <Link
                  key={cat.slug}
                  href={buildInsightsHref({
                    q: activeFilters.q,
                    category: active ? undefined : cat.slug,
                    tag: activeFilters.tag,
                  })}
                  className={`min-h-9 inline-flex items-center rounded-lg border px-4 py-1.5 text-xs font-semibold transition-all duration-150 ${
                    active
                      ? "border-navy bg-navy text-white shadow-2xs"
                      : "border-border bg-surface text-navy-muted hover:border-teal hover:text-navy"
                  }`}
                >
                  {cat.name}
                </Link>
              );
            })}
          </div>
        ) : null}

        {/* Tags */}
        {tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Filter by tag">
            <span className="text-xs font-medium text-slate-muted">Tags:</span>
            {tags.map((t) => {
              const active = activeFilters.tag === t.slug;
              return (
                <Link
                  key={t.slug}
                  href={buildInsightsHref({
                    q: activeFilters.q,
                    category: activeFilters.category,
                    tag: active ? undefined : t.slug,
                  })}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? "border-navy bg-navy text-white font-semibold"
                      : "border-border bg-surface text-navy-muted hover:border-teal hover:text-navy"
                  }`}
                >
                  #{t.name}
                </Link>
              );
            })}
            {hasFilters ? (
              <Link
                href="/insights"
                className="ml-2 text-xs font-semibold text-navy underline underline-offset-4 hover:text-hover-accent"
              >
                Clear filters
              </Link>
            ) : null}
          </div>
        ) : null}

        {articles.length === 0 ? (
          <Card surface="white" className="mt-8">
            <Text variant="muted">
              No articles match your active search or filters.
            </Text>
            {hasFilters ? (
              <div className="mt-4">
                <Link
                  href="/insights"
                  className="text-sm font-semibold text-navy underline underline-offset-4 hover:text-hover-accent"
                >
                  View all articles
                </Link>
              </div>
            ) : null}
          </Card>
        ) : (
          <LazySection>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <Card
                key={article.slug}
                surface="white"
                interactive
                className="group flex flex-col justify-between"
              >
                <div>
                  {article.featuredImage?.url ? (
                    <div className="mb-5 overflow-hidden rounded-lg border border-border/70 bg-canvas">
                      <CmsMediaImage
                        media={article.featuredImage}
                        altOverride={article.featuredImageAlt}
                        fallbackAlt={article.title}
                        className="aspect-16/10 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    {article.category ? (
                      <Badge variant="neutral">{article.category.name}</Badge>
                    ) : null}
                    {article.isFeatured ? (
                      <Badge variant="teal">Featured</Badge>
                    ) : null}
                  </div>

                  <Heading as="h3" className="mt-3.5 text-ink">
                    {article.title}
                  </Heading>
                  <Text variant="muted" className="mt-2 text-sm">
                    {article.excerpt}
                  </Text>
                </div>

                <div className="mt-6 space-y-3 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-navy-muted">
                    <span>{article.author?.name ?? "NAVOSYS Editorial"}</span>
                    <span className="inline-flex items-center gap-1">
                      <ClockIcon className="h-3.5 w-3.5 text-teal" />
                      <span>{article.readingTimeMinutes} min read</span>
                    </span>
                  </div>
                  <Link
                    href={article.fullPath}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy transition-colors hover:text-hover-accent"
                  >
                    <span>Read article</span>
                    <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </Card>
              ))}
            </div>
          </LazySection>
        )}

        {pagination.pageCount > 1 ? (
          <nav
            aria-label="Insights pagination"
            className="mt-10 flex items-center justify-center gap-3"
          >
            {pagination.page > 1 ? (
              <Link
                href={buildInsightsHref({
                  q: activeFilters.q,
                  category: activeFilters.category,
                  tag: activeFilters.tag,
                  page: pagination.page - 1,
                })}
                className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-navy transition-colors hover:border-teal hover:bg-canvas"
              >
                Previous
              </Link>
            ) : null}
            <span className="text-sm text-slate-muted">
              Page {pagination.page} of {pagination.pageCount}
            </span>
            {pagination.page < pagination.pageCount ? (
              <Link
                href={buildInsightsHref({
                  q: activeFilters.q,
                  category: activeFilters.category,
                  tag: activeFilters.tag,
                  page: pagination.page + 1,
                })}
                className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-navy transition-colors hover:border-teal hover:bg-canvas"
              >
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </Container>
    </Section>
  );
}
