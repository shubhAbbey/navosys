import { getAllPublishedArticlesForStatic } from "@/lib/strapi/articles";
import { getAllPublishedCaseStudies } from "@/lib/strapi/case-studies";
import { getAllPublishedIndustries } from "@/lib/strapi/industries";
import { getAllPublishedPages } from "@/lib/strapi/pages";
import { getAllPublishedServices } from "@/lib/strapi/services";

export interface DiscoverableRouteOption {
  path: string;
  label: string;
  group:
    | "Core"
    | "Conversion"
    | "Services"
    | "Industries"
    | "Case Studies"
    | "Insights"
    | "Legal & Company";
}

const EXCLUDED_TEST_PREFIXES = ["/p05-test", "/p06-section-builder-test", "/admin", "/api"];

const CORE_FALLBACK_ROUTES: DiscoverableRouteOption[] = [
  { path: "/", label: "Homepage (/)", group: "Core" },
  { path: "/services", label: "Services Overview (/services)", group: "Core" },
  { path: "/industries", label: "Industries Overview (/industries)", group: "Core" },
  { path: "/case-studies", label: "Case Studies (/case-studies)", group: "Core" },
  { path: "/insights", label: "Insights (/insights)", group: "Core" },
  { path: "/about", label: "About NAVOSYS (/about)", group: "Legal & Company" },
  { path: "/approach", label: "Our Approach (/approach)", group: "Legal & Company" },
  { path: "/contact", label: "Contact NAVOSYS (/contact)", group: "Conversion" },
  {
    path: "/contact/get-quote",
    label: "Get a Quote (/contact/get-quote)",
    group: "Conversion",
  },
  {
    path: "/contact/book-consultation",
    label: "Book a Consultation (/contact/book-consultation)",
    group: "Conversion",
  },
  {
    path: "/contact/request-assessment",
    label: "Request an Assessment (/contact/request-assessment)",
    group: "Conversion",
  },
];

function isPromotablePath(path: string): boolean {
  return !EXCLUDED_TEST_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

/**
 * Discovers real published public routes from Strapi CMS (with safe fallback core routes
 * if Strapi is unreachable) for the authenticated UTM URL Builder.
 */
export async function getDiscoverablePublicRoutes(): Promise<
  DiscoverableRouteOption[]
> {
  const [pages, services, industries, caseStudies, articles] =
    await Promise.all([
      getAllPublishedPages(),
      getAllPublishedServices(),
      getAllPublishedIndustries(),
      getAllPublishedCaseStudies(),
      getAllPublishedArticlesForStatic(),
    ]);

  const seen = new Set<string>();
  const results: DiscoverableRouteOption[] = [];

  const pushUnique = (opt: DiscoverableRouteOption) => {
    if (!isPromotablePath(opt.path) || seen.has(opt.path)) {
      return;
    }
    seen.add(opt.path);
    results.push(opt);
  };

  for (const page of pages) {
    if (!page.isIndexable || page.seo?.noIndex) continue;
    let group: DiscoverableRouteOption["group"] = "Core";
    if (page.pageType === "contact") group = "Conversion";
    else if (page.pageType === "legal" || page.pageType === "careers") {
      group = "Legal & Company";
    }
    pushUnique({
      path: page.fullPath,
      label: `${page.title} (${page.fullPath})`,
      group,
    });
  }

  for (const svc of services) {
    if (!svc.isIndexable) continue;
    pushUnique({
      path: svc.fullPath,
      label: `${svc.title} (${svc.fullPath})`,
      group: "Services",
    });
  }

  for (const ind of industries) {
    if (!ind.isIndexable) continue;
    pushUnique({
      path: ind.fullPath,
      label: `${ind.title} (${ind.fullPath})`,
      group: "Industries",
    });
  }

  for (const cs of caseStudies) {
    if (!cs.isIndexable) continue;
    pushUnique({
      path: cs.fullPath,
      label: `${cs.title} (${cs.fullPath})`,
      group: "Case Studies",
    });
  }

  for (const art of articles) {
    if (!art.isIndexable) continue;
    pushUnique({
      path: art.fullPath,
      label: `${art.title} (${art.fullPath})`,
      group: "Insights",
    });
  }

  if (results.length === 0) {
    return CORE_FALLBACK_ROUTES;
  }

  for (const fallback of CORE_FALLBACK_ROUTES) {
    pushUnique(fallback);
  }

  return results;
}
