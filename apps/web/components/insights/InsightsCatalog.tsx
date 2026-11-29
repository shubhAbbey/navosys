import Link from "next/link";
import { Badge, Button, Card, Container, Heading, Section, Text } from "@/components/ui";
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
            <Text variant="eyebrow" className="text-teal-deep">
              Published Engineering Articles
            </Text>
            <Heading as="h2" id="insights-catalog-heading" className="mt-2">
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
            <Input
              id="insights-search-input"
              name="q"
              type="search"
              defaultValue={activeFilters.q ?? ""}
              placeholder="Search articles, cloud, automation..."
            />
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
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                !activeFilters.category
                  ? "border-navy bg-navy text-canvas"
                  : "border-border bg-canvas text-navy hover:bg-ivory"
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
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-navy bg-navy text-canvas"
                      : "border-border bg-canvas text-navy hover:bg-ivory"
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
            <span className="text-xs font-medium text-navy-muted">Tags:</span>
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
                      ? "border-teal-deep bg-teal-deep text-canvas font-semibold"
                      : "border-border bg-canvas text-navy-muted hover:text-navy"
                  }`}
                >
                  #{t.name}
                </Link>
              );
            })}
            {hasFilters ? (
              <Link
                href="/insights"
                className="ml-2 text-xs font-semibold text-teal-deep underline underline-offset-4 hover:text-navy"
              >
                Clear filters
              </Link>
            ) : null}
          </div>
        ) : null}

        {articles.length === 0 ? (
          <Card surface="ivory" className="mt-8">
            <Text variant="muted">
              No articles match your active search or filters.
            </Text>
            {hasFilters ? (
              <div className="mt-4">
                <Link
                  href="/insights"
                  className="text-sm font-semibold text-teal-deep underline underline-offset-4 hover:text-navy"
                >
                  View all articles
                </Link>
              </div>
            ) : null}
          </Card>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <Card
                key={article.slug}
                surface="ivory"
                interactive
                className="flex flex-col justify-between"
              >
                <div>
                  {article.featuredImage?.url ? (
                    <div className="mb-5 overflow-hidden rounded-md">
                      <CmsMediaImage
                        media={article.featuredImage}
                        altOverride={article.featuredImageAlt}
                        fallbackAlt={article.title}
                        className="aspect-16/10 w-full object-cover"
                      />
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    {article.category ? (
                      <Badge variant="neutral">{article.category.name}</Badge>
                    ) : null}
                    {article.isFeatured ? (
                      <Badge variant="gold">Featured</Badge>
                    ) : null}
                  </div>

                  <Heading as="h3" className="mt-3">
                    {article.title}
                  </Heading>
                  <Text variant="muted" className="mt-2.5 text-sm">
                    {article.excerpt}
                  </Text>
                </div>

                <div className="mt-6 space-y-3 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-navy-muted">
                    <span>{article.author?.name ?? "NAVOSYS Editorial"}</span>
                    <span>{article.readingTimeMinutes} min read</span>
                  </div>
                  <Link
                    href={article.fullPath}
                    className="inline-block text-sm font-semibold text-teal-deep underline underline-offset-4 hover:text-navy"
                  >
                    Read article
                  </Link>
                </div>
              </Card>
            ))}
          </div>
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
                className="rounded-md border border-border bg-canvas px-4 py-2 text-sm font-semibold text-navy hover:bg-ivory"
              >
                Previous
              </Link>
            ) : null}
            <span className="text-sm text-navy-muted">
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
                className="rounded-md border border-border bg-canvas px-4 py-2 text-sm font-semibold text-navy hover:bg-ivory"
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
