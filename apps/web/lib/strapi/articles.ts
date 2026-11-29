import type {
  CmsArticle,
  CmsArticleSummary,
  CmsCategory,
  CmsTag,
} from "@/types/cms";
import { fetchStrapi } from "@/lib/strapi/client";
import {
  buildSectionsPopulateQuery,
  normalizeMedia,
  normalizeSections,
  normalizeSeo,
} from "@/lib/strapi/normalizers";
import { normalizePath } from "@/lib/routes/normalize";

interface StrapiPaginationMeta {
  pagination?: {
    page: number;
    pageSize: number;
    pageCount: number;
    total: number;
  };
}

interface StrapiCollectionResponse<T> {
  data: T[];
  meta?: StrapiPaginationMeta;
}

const ARTICLE_SECTION_UIDS = [
  "sections.rich-text",
  "sections.card-grid",
  "sections.cta-banner",
  "sections.faq-accordion",
  "sections.image-text",
] as const;

const ARTICLE_LIST_POPULATE = [
  "populate[featuredImage]=true",
  "populate[category]=true",
  "populate[tags]=true",
  "populate[author]=true",
].join("&");

const ARTICLE_DETAIL_POPULATE = [
  ARTICLE_LIST_POPULATE,
  "populate[relatedArticles][populate]=featuredImage",
  "populate[relatedServices][populate]=featuredImage",
  "populate[relatedIndustries][populate]=featuredImage",
  "populate[primaryCta]=true",
  "populate[secondaryCta]=true",
  "populate[seo][populate]=ogImage",
  buildSectionsPopulateQuery(ARTICLE_SECTION_UIDS),
].join("&");

export function normalizeArticleSummary(
  raw: CmsArticleSummary
): CmsArticleSummary {
  const slug = raw.slug.trim().toLowerCase();
  const fullPath = raw.fullPath
    ? normalizePath(raw.fullPath)
    : `/insights/${slug}`;

  return {
    ...raw,
    slug,
    fullPath,
    featuredImage: normalizeMedia(raw.featuredImage),
    readingTimeMinutes: raw.readingTimeMinutes ?? 5,
    category: raw.category ?? null,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    author: raw.author ?? null,
    isFeatured: Boolean(raw.isFeatured),
    isIndexable: raw.isIndexable !== false,
  };
}

function normalizeArticle(raw: CmsArticle): CmsArticle {
  const base = normalizeArticleSummary(raw);
  return {
    ...base,
    content: raw.content ?? "",
    relatedArticles: Array.isArray(raw.relatedArticles)
      ? raw.relatedArticles.map(normalizeArticleSummary)
      : [],
    relatedServices: Array.isArray(raw.relatedServices)
      ? raw.relatedServices.map((s) => ({
          ...s,
          fullPath: normalizePath(s.fullPath || `/services/${s.slug}`),
          featuredImage: normalizeMedia(s.featuredImage),
          isIndexable: s.isIndexable !== false,
        }))
      : [],
    relatedIndustries: Array.isArray(raw.relatedIndustries)
      ? raw.relatedIndustries.map((ind) => ({
          ...ind,
          fullPath: normalizePath(ind.fullPath || `/industries/${ind.slug}`),
          featuredImage: normalizeMedia(ind.featuredImage),
          isIndexable: ind.isIndexable !== false,
        }))
      : [],
    primaryCta: raw.primaryCta ?? null,
    secondaryCta: raw.secondaryCta ?? null,
    seo: normalizeSeo(raw.seo),
    sections: normalizeSections(raw.sections),
  };
}

export interface ArticleFilterOptions {
  category?: string;
  tag?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface ArticlesPageResult {
  articles: CmsArticleSummary[];
  pagination: {
    page: number;
    pageSize: number;
    pageCount: number;
    total: number;
  };
}

export async function getPublishedArticles(
  options: ArticleFilterOptions = {}
): Promise<ArticlesPageResult> {
  const page = Math.max(1, Number(options.page) || 1);
  const pageSize = Math.min(24, Math.max(1, Number(options.pageSize) || 6));

  const params: string[] = [
    ARTICLE_LIST_POPULATE,
    "sort[0]=publishedDate:desc",
    "sort[1]=title:asc",
    `pagination[page]=${page}`,
    `pagination[pageSize]=${pageSize}`,
  ];

  const category = options.category?.trim().toLowerCase();
  if (category && /^[a-z0-9-]+$/.test(category)) {
    params.push(`filters[category][slug][$eq]=${encodeURIComponent(category)}`);
  }

  const tag = options.tag?.trim().toLowerCase();
  if (tag && /^[a-z0-9-]+$/.test(tag)) {
    params.push(`filters[tags][slug][$eq]=${encodeURIComponent(tag)}`);
  }

  const q = options.q?.trim();
  if (q && q.length <= 120) {
    const encodedQ = encodeURIComponent(q);
    params.push(`filters[$or][0][title][$containsi]=${encodedQ}`);
    params.push(`filters[$or][1][excerpt][$containsi]=${encodedQ}`);
    params.push(`filters[$or][2][content][$containsi]=${encodedQ}`);
  }

  const response = await fetchStrapi<StrapiCollectionResponse<CmsArticleSummary>>(
    `/api/articles?${params.join("&")}`,
    {
      tags: ["articles"],
      revalidate: 60,
    }
  );

  if (!response || !Array.isArray(response.data)) {
    return {
      articles: [],
      pagination: { page: 1, pageSize, pageCount: 1, total: 0 },
    };
  }

  const articles = response.data.map(normalizeArticleSummary);
  const pagination = response.meta?.pagination ?? {
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(articles.length / pageSize)),
    total: articles.length,
  };

  return { articles, pagination };
}

export async function getAllPublishedArticlesForStatic(): Promise<
  CmsArticleSummary[]
> {
  const response = await fetchStrapi<StrapiCollectionResponse<CmsArticleSummary>>(
    `/api/articles?${ARTICLE_LIST_POPULATE}&sort[0]=publishedDate:desc&pagination[pageSize]=100`,
    {
      tags: ["articles"],
      revalidate: 60,
    }
  );

  if (!response || !Array.isArray(response.data)) {
    return [];
  }

  return response.data.map(normalizeArticleSummary);
}

export async function getPublishedArticleByPath(
  fullPath: string,
  options: { preview?: boolean } = {}
): Promise<CmsArticle | null> {
  const normalized = normalizePath(fullPath);
  if (!normalized.startsWith("/insights/")) {
    return null;
  }

  const encodedPath = encodeURIComponent(normalized);
  const canQueryDraft =
    Boolean(options.preview) && Boolean(process.env.STRAPI_API_TOKEN?.trim());
  const statusParam = canQueryDraft ? "&status=draft" : "";

  const response = await fetchStrapi<StrapiCollectionResponse<CmsArticle>>(
    `/api/articles?filters[fullPath][$eq]=${encodedPath}&${ARTICLE_DETAIL_POPULATE}${statusParam}`,
    {
      tags: ["articles", `article:${normalized}`],
      ...(options.preview ? { cache: "no-store" } : { revalidate: 60 }),
    }
  );

  if (!response || !Array.isArray(response.data) || response.data.length === 0) {
    return null;
  }

  return normalizeArticle(response.data[0]);
}

export async function getArticleFilterMeta(): Promise<{
  categories: CmsCategory[];
  tags: CmsTag[];
}> {
  const [catRes, tagRes] = await Promise.all([
    fetchStrapi<StrapiCollectionResponse<CmsCategory>>(
      "/api/categories?sort[0]=order:asc&sort[1]=name:asc&pagination[pageSize]=50",
      { tags: ["categories"], revalidate: 60 }
    ),
    fetchStrapi<StrapiCollectionResponse<CmsTag>>(
      "/api/tags?sort[0]=name:asc&pagination[pageSize]=50",
      { tags: ["tags"], revalidate: 60 }
    ),
  ]);

  return {
    categories: Array.isArray(catRes?.data) ? catRes.data : [],
    tags: Array.isArray(tagRes?.data) ? tagRes.data : [],
  };
}
