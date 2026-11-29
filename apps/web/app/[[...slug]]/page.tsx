import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import type { ReactNode } from "react";
import {
  CaseStudiesCatalog,
  CaseStudyDetailView,
} from "@/components/case-studies";
import { LeadCaptureForm } from "@/components/forms";
import { IndustriesCatalog, IndustryDetailView } from "@/components/industries";
import { ArticleDetailView, InsightsCatalog } from "@/components/insights";
import { CtaBannerSection, SectionRenderer } from "@/components/sections";
import { Breadcrumbs, StructuredData } from "@/components/seo";
import { ServiceDetailView, ServicesCatalog } from "@/components/services";
import {
  Alert,
  Badge,
  Card,
  Container,
  Heading,
  Section,
  Text,
} from "@/components/ui";
import {
  hasExplicitConversionSection,
  shouldSuppressConversionUi,
} from "@/lib/conversion/cta-audit";
import {
  buildPageMetadata,
  buildPageStructuredData,
} from "@/lib/seo/metadata";
import {
  buildBreadcrumbs,
  detectRouteConflicts,
  isSafeInternalPath,
  pathToSlugArray,
  slugArrayToPath,
} from "@/lib/routes/normalize";
import {
  getAllPublishedArticlesForStatic,
  getArticleFilterMeta,
  getPublishedArticleByPath,
  getPublishedArticles,
} from "@/lib/strapi/articles";
import {
  getAllPublishedCaseStudies,
  getPublishedCaseStudyByPath,
} from "@/lib/strapi/case-studies";
import {
  getFormDefinition,
  resolveFormKindFromPage,
} from "@/lib/strapi/forms";
import { getGlobalLayoutData } from "@/lib/strapi/global";
import {
  getAllPublishedIndustries,
  getPublishedIndustryByPath,
} from "@/lib/strapi/industries";
import {
  getAllPublishedPages,
  getPublishedPageByPath,
  getRedirectByPath,
} from "@/lib/strapi/pages";
import {
  getAllPublishedServices,
  getPublishedServiceByPath,
} from "@/lib/strapi/services";
import { normalizeLeadPrefill } from "@/lib/validation/leads";
import type { BreadcrumbItem, CmsPage, SiteLayoutData } from "@/types/cms";

export const revalidate = 60;

interface CatchAllPageProps {
  params: Promise<{ slug?: string[] }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

async function isDraftPreviewEnabled(): Promise<boolean> {
  try {
    const draft = await draftMode();
    return draft.isEnabled;
  } catch {
    return false;
  }
}

export async function generateStaticParams(): Promise<
  Array<{ slug?: string[] }>
> {
  const [pages, services, industries, caseStudies, articles] = await Promise.all([
    getAllPublishedPages(),
    getAllPublishedServices(),
    getAllPublishedIndustries(),
    getAllPublishedCaseStudies(),
    getAllPublishedArticlesForStatic(),
  ]);

  const combined = [
    ...pages.map((p) => ({ fullPath: p.fullPath, documentId: p.documentId })),
    ...services.map((s) => ({ fullPath: s.fullPath, documentId: s.documentId })),
    ...industries.map((i) => ({ fullPath: i.fullPath, documentId: i.documentId })),
    ...caseStudies.map((c) => ({ fullPath: c.fullPath, documentId: c.documentId })),
    ...articles.map((a) => ({ fullPath: a.fullPath, documentId: a.documentId })),
  ];
  const conflicts = new Set(
    detectRouteConflicts(combined).map((conflict) => conflict.fullPath)
  );

  const uniquePaths = Array.from(
    new Set(combined.map((item) => item.fullPath))
  ).filter((fullPath) => !conflicts.has(fullPath));

  return uniquePaths.map((fullPath) => {
    const segments = pathToSlugArray(fullPath);
    return segments.length === 0 ? {} : { slug: segments };
  });
}

export async function generateMetadata({
  params,
}: CatchAllPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const normalizedPath = slugArrayToPath(resolvedParams.slug);
  const preview = await isDraftPreviewEnabled();

  const [layout, pageResult] = await Promise.all([
    getGlobalLayoutData(),
    getPublishedPageByPath(normalizedPath, { preview }),
  ]);

  if (pageResult.page) {
    return buildPageMetadata(pageResult.page, layout.global);
  }

  if (normalizedPath.startsWith("/services/")) {
    const service = await getPublishedServiceByPath(normalizedPath, {
      preview,
    });
    if (service) {
      return buildPageMetadata(service, layout.global);
    }
  }

  if (normalizedPath.startsWith("/industries/")) {
    const industry = await getPublishedIndustryByPath(normalizedPath, {
      preview,
    });
    if (industry) {
      return buildPageMetadata(industry, layout.global);
    }
  }

  if (normalizedPath.startsWith("/case-studies/")) {
    const caseStudy = await getPublishedCaseStudyByPath(normalizedPath, {
      preview,
    });
    if (caseStudy) {
      return buildPageMetadata(caseStudy, layout.global);
    }
  }

  if (normalizedPath.startsWith("/insights/")) {
    const article = await getPublishedArticleByPath(normalizedPath, {
      preview,
    });
    if (article) {
      return buildPageMetadata(
        {
          title: article.title,
          fullPath: article.fullPath,
          summary: article.excerpt,
          isIndexable: article.isIndexable,
          seo: article.seo,
        },
        layout.global
      );
    }
  }

  return {
    title: layout.global.defaultSeoTitle || "NAVOSYS — Technical Foundation",
    description:
      layout.global.defaultSeoDescription ||
      "NAVOSYS enterprise technology services platform.",
  };
}

function renderOverviewWithCatalog(
  page: CmsPage,
  breadcrumbs: BreadcrumbItem[],
  structuredData: Record<string, unknown>,
  catalog: ReactNode,
  global: SiteLayoutData["global"]
) {
  const sortedSections = [...(page.sections ?? [])]
    .filter((section) => section.isVisible !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const topSections = sortedSections.filter((s) => (s.sortOrder ?? 0) < 50);
  const bottomSections = sortedSections.filter((s) => (s.sortOrder ?? 0) >= 50);

  const conversionConfig = global.conversionConfig;
  const suppressConversion = shouldSuppressConversionUi({
    pathname: page.fullPath,
    pageType: page.pageType,
    excludedPaths: conversionConfig?.excludedPaths,
    excludedPageTypes: conversionConfig?.excludedPageTypes,
  });
  const shouldInjectEndCta =
    !suppressConversion &&
    (conversionConfig?.enableOverviewEndCta ?? true) &&
    !hasExplicitConversionSection(sortedSections);

  return (
    <main id="main-content" className="bg-canvas text-navy">
      <StructuredData data={structuredData} />
      {page.showBreadcrumbs && breadcrumbs.length > 1 ? (
        <div className="bg-canvas pt-6">
          <Container size="wide">
            <Breadcrumbs items={breadcrumbs} />
          </Container>
        </div>
      ) : null}
      <SectionRenderer sections={topSections} />
      {catalog}
      <SectionRenderer sections={bottomSections} />
      {shouldInjectEndCta ? (
        <CtaBannerSection
          section={{
            __component: "sections.cta-banner",
            eyebrow: "Next Steps",
            heading: "Ready to Scope Your Engineering Initiative?",
            body: "Request a tailored project estimate or schedule an engineering consultation with NAVOSYS.",
            variant: "footer_cta",
            primaryCta: global.primaryCta,
            secondaryCta: global.secondaryCta,
            surface: "navy",
            spacing: "default",
          }}
        />
      ) : null}
    </main>
  );
}

export default async function CmsCatchAllPage({
  params,
  searchParams,
}: CatchAllPageProps) {
  const resolvedParams = await params;
  const resolvedSearch = searchParams ? await searchParams : {};
  const normalizedPath = slugArrayToPath(resolvedParams.slug);
  const preview = await isDraftPreviewEnabled();

  const redirectRecord = await getRedirectByPath(normalizedPath);
  if (redirectRecord) {
    const target = redirectRecord.destinationPath;
    if (isSafeInternalPath(target) || /^https?:\/\//i.test(target)) {
      if (redirectRecord.permanent) {
        permanentRedirect(target);
      }
      redirect(target);
    }
  }

  const [layout, pageResult] = await Promise.all([
    getGlobalLayoutData(),
    getPublishedPageByPath(normalizedPath, { preview }),
  ]);

  if (pageResult.conflict) {
    return (
      <main id="main-content" className="bg-canvas text-navy">
        <Section surface="ivory" spacing="spacious">
          <Container size="narrow">
            <Alert variant="error" title="Route conflict detected">
              Multiple CMS records resolve to <code>{normalizedPath}</code>.
              Resolve the duplicate path in Strapi Admin.
            </Alert>
          </Container>
        </Section>
      </main>
    );
  }

  if (!pageResult.page) {
    if (normalizedPath.startsWith("/services/")) {
      const service = await getPublishedServiceByPath(normalizedPath, {
        preview,
      });
      if (service) {
        const serviceStructuredData = buildPageStructuredData(
          service,
          layout.global,
          [
            { label: "Home", href: "/" },
            { label: "Services", href: "/services" },
            { label: service.title, href: service.fullPath },
          ]
        );
        return (
          <main id="main-content" className="bg-canvas text-navy">
            <StructuredData data={serviceStructuredData} />
            <ServiceDetailView service={service} />
          </main>
        );
      }
    }

    if (normalizedPath.startsWith("/industries/")) {
      const industry = await getPublishedIndustryByPath(normalizedPath, {
        preview,
      });
      if (industry) {
        const industryStructuredData = buildPageStructuredData(
          industry,
          layout.global,
          [
            { label: "Home", href: "/" },
            { label: "Industries", href: "/industries" },
            { label: industry.title, href: industry.fullPath },
          ]
        );
        return (
          <main id="main-content" className="bg-canvas text-navy">
            <StructuredData data={industryStructuredData} />
            <IndustryDetailView industry={industry} />
          </main>
        );
      }
    }

    if (normalizedPath.startsWith("/case-studies/")) {
      const caseStudy = await getPublishedCaseStudyByPath(normalizedPath, {
        preview,
      });
      if (caseStudy) {
        const caseStudyStructuredData = buildPageStructuredData(
          caseStudy,
          layout.global,
          [
            { label: "Home", href: "/" },
            { label: "Case Studies", href: "/case-studies" },
            { label: caseStudy.title, href: caseStudy.fullPath },
          ]
        );
        return (
          <main id="main-content" className="bg-canvas text-navy">
            <StructuredData data={caseStudyStructuredData} />
            <CaseStudyDetailView caseStudy={caseStudy} />
          </main>
        );
      }
    }

    if (normalizedPath.startsWith("/insights/")) {
      const article = await getPublishedArticleByPath(normalizedPath, {
        preview,
      });
      if (article) {
        const articleStructuredData = buildPageStructuredData(
          {
            title: article.title,
            fullPath: article.fullPath,
            summary: article.excerpt,
            isIndexable: article.isIndexable,
            seo: article.seo,
          },
          layout.global,
          [
            { label: "Home", href: "/" },
            { label: "Insights", href: "/insights" },
            { label: article.title, href: article.fullPath },
          ]
        );
        return (
          <main id="main-content" className="bg-canvas text-navy">
            <StructuredData data={articleStructuredData} />
            <ArticleDetailView article={article} />
          </main>
        );
      }
    }

    if (normalizedPath === "/" && pageResult.source === "offline") {
      return (
        <main id="main-content" className="bg-canvas text-navy">
          <Section
            surface="ivory"
            spacing="spacious"
            aria-labelledby="foundation-heading"
            className="flex min-h-[65vh] items-center"
          >
            <Container size="narrow">
              <Card surface="white">
                <Badge variant="teal">
                  Phase 08 — Dynamic Services Ready
                </Badge>
                <Heading as="h1" id="foundation-heading" className="mt-4">
                  NAVOSYS Web Workspace Initialized
                </Heading>
                <Text variant="lead" className="mt-4 text-navy-muted">
                  Catch-all CMS routing, SEO metadata, and dynamic service
                  discovery are active. Connect Strapi CMS to render published
                  CMS pages and services.
                </Text>
              </Card>
            </Container>
          </Section>
        </main>
      );
    }

    notFound();
  }

  const { page } = pageResult;
  const breadcrumbs = buildBreadcrumbs(page);
  const structuredData = buildPageStructuredData(
    page,
    layout.global,
    breadcrumbs
  );
  const hasSections = Array.isArray(page.sections) && page.sections.length > 0;

  if (page.pageType === "services_overview") {
    const services = await getAllPublishedServices();
    return renderOverviewWithCatalog(
      page,
      breadcrumbs,
      structuredData,
      <ServicesCatalog services={services} />,
      layout.global
    );
  }

  if (page.pageType === "industries_overview") {
    const industries = await getAllPublishedIndustries();
    return renderOverviewWithCatalog(
      page,
      breadcrumbs,
      structuredData,
      <IndustriesCatalog industries={industries} />,
      layout.global
    );
  }

  if (page.pageType === "case_studies_overview") {
    const caseStudies = await getAllPublishedCaseStudies();
    return renderOverviewWithCatalog(
      page,
      breadcrumbs,
      structuredData,
      <CaseStudiesCatalog caseStudies={caseStudies} />,
      layout.global
    );
  }

  if (page.pageType === "insights_overview") {
    const pickParam = (v: string | string[] | undefined) =>
      Array.isArray(v) ? v[0] : v;
    const q = pickParam(resolvedSearch.q);
    const category = pickParam(resolvedSearch.category);
    const tag = pickParam(resolvedSearch.tag);
    const rawPage = Number(pickParam(resolvedSearch.page));
    const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

    const [{ articles, pagination }, filterMeta] = await Promise.all([
      getPublishedArticles({ q, category, tag, page: currentPage, pageSize: 6 }),
      getArticleFilterMeta(),
    ]);

    return renderOverviewWithCatalog(
      page,
      breadcrumbs,
      structuredData,
      <InsightsCatalog
        articles={articles}
        categories={filterMeta.categories}
        tags={filterMeta.tags}
        activeFilters={{ q, category, tag }}
        pagination={pagination}
      />,
      layout.global
    );
  }

  if (page.pageType === "contact") {
    const formKind = resolveFormKindFromPage(page.fullPath, page.sections);
    const [formDef, services, industries] = await Promise.all([
      getFormDefinition(formKind),
      getAllPublishedServices(),
      getAllPublishedIndustries(),
    ]);
    const prefill = normalizeLeadPrefill(resolvedSearch, {
      allowedServices: services.map((s) => s.slug),
      allowedIndustries: industries.map((i) => i.slug),
      allowedAssessments: formDef.selectOptions?.assessments?.map((a) => a.slug),
    });

    const filteredSections = (page.sections ?? []).filter(
      (section) => section.__component !== "sections.form-placeholder"
    );
    const filteredPage: CmsPage = {
      ...page,
      sections: filteredSections,
    };

    return renderOverviewWithCatalog(
      filteredPage,
      breadcrumbs,
      structuredData,
      <LeadCaptureForm
        definition={formDef}
        services={services}
        industries={industries}
        global={layout.global}
        prefill={prefill}
        sourcePath={page.fullPath}
      />,
      layout.global
    );
  }

  return (
    <main id="main-content" className="bg-canvas text-navy">
      <StructuredData data={structuredData} />

      {preview ||
      (page.showBreadcrumbs && breadcrumbs.length > 1 && hasSections) ? (
        <div className="bg-canvas pt-6">
          <Container size="wide">
            {preview ? (
              <Alert
                variant="warning"
                title="Preview mode active"
                className="mb-4"
              >
                Viewing CMS content in preview mode.{" "}
                <a
                  href={`/api/preview?exit=true&path=${encodeURIComponent(normalizedPath)}`}
                  className="font-semibold underline underline-offset-4"
                >
                  Exit preview
                </a>
              </Alert>
            ) : null}
            {page.showBreadcrumbs && breadcrumbs.length > 1 && hasSections ? (
              <Breadcrumbs items={breadcrumbs} />
            ) : null}
          </Container>
        </div>
      ) : null}

      {hasSections ? (
        <SectionRenderer sections={page.sections} />
      ) : (
        <Section
          surface="ivory"
          spacing="default"
          aria-labelledby="page-heading"
          className="min-h-[65vh]"
        >
          <Container size="default">
            {page.showBreadcrumbs ? <Breadcrumbs items={breadcrumbs} /> : null}

            <Card surface="sand">
              <Badge variant="neutral">{page.pageType}</Badge>
              <Heading as="h1" id="page-heading" className="mt-4">
                {page.title}
              </Heading>
              {page.summary ? (
                <Text variant="lead" className="mt-4 text-navy-muted">
                  {page.summary}
                </Text>
              ) : null}
              {page.body ? (
                <Text className="mt-4 text-navy">{page.body}</Text>
              ) : null}
            </Card>
          </Container>
        </Section>
      )}
    </main>
  );
}
