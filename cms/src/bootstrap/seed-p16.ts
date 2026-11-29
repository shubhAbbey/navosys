import type { Core } from '@strapi/strapi';
import {
  ensurePublicReadPermissions,
  ensurePublishedCollectionEntry,
  ensurePublishedPageEntry,
  ensurePublishedRelationField,
  findPublishedIdsBySlugs,
} from './collection-seed-helper';
import { ensureSeedMediaAsset } from './media-helper';

const PUBLIC_INSIGHTS_ACTIONS = [
  'api::article.article.find',
  'api::article.article.findOne',
  'api::category.category.find',
  'api::category.category.findOne',
  'api::tag.tag.find',
  'api::tag.tag.findOne',
  'api::author.author.find',
  'api::author.author.findOne',
] as const;

async function ensureTaxonomyEntry(
  strapi: Core.Strapi,
  uid: 'api::category.category' | 'api::tag.tag' | 'api::author.author',
  slug: string,
  data: Record<string, unknown>
): Promise<string> {
  const docs = strapi.documents(uid) as unknown as {
    findMany: (p?: Record<string, unknown>) => Promise<Array<{ documentId: string }>>;
    create: (p: Record<string, unknown>) => Promise<{ documentId: string }>;
  };
  const existing = await docs.findMany({ filters: { slug }, status: 'published' });
  if (existing.length > 0) {
    return existing[0].documentId;
  }
  const created = await docs.create({
    status: 'published',
    data: { ...data, slug },
  });
  return created.documentId;
}

export async function seedInsightsArticles(strapi: Core.Strapi): Promise<void> {
  await ensurePublicReadPermissions(strapi, PUBLIC_INSIGHTS_ACTIONS);

  const cloudVisual = await ensureSeedMediaAsset(strapi, {
    folderSegments: ['seed-assets', 'insights'],
    fileName: 'navosys-insights-cloud-systems.png',
    alternativeText:
      'Swiss architectural diagram showing phased cloud migration waves and infrastructure checkpoints',
    caption: 'NAVOSYS Insights — Cloud & Infrastructure Architecture Visual',
  });
  const engVisual = await ensureSeedMediaAsset(strapi, {
    folderSegments: ['seed-assets', 'insights'],
    fileName: 'navosys-insights-engineering.png',
    alternativeText:
      'Editorial geometric illustration of modular application architecture and data governance layers',
    caption: 'NAVOSYS Insights — Software & Data Engineering Visual',
  });

  await ensurePublishedPageEntry(strapi, '/insights', {
    title: 'Insights',
    slug: 'insights',
    pageType: 'insights_overview',
    summary:
      'Architectural field notes, migration checklists, automation trade-offs, and software engineering guidance from the NAVOSYS team.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Insights & Engineering Articles | NAVOSYS',
      metaDescription:
        'Practical architectural guidance across Cloud & IT, AI & Intelligent Automation, Software Engineering, and Data Analytics.',
      noIndex: false,
      noFollow: false,
      structuredDataType: 'CollectionPage',
    },
    sections: [
      {
        __component: 'sections.hero',
        eyebrow: 'Insights & Technical Notes',
        heading: 'Engineering Perspectives Built for Production Reality',
        subheading:
          'Concrete checklists, trade-off frameworks, and reference patterns across cloud infrastructure, governed automation, maintainable software, and data reliability.',
        alignment: 'left',
        primaryCta: {
          label: 'Book a Consultation',
          url: '/contact/book-consultation',
          variant: 'primary',
          isVisible: true,
        },
        secondaryCta: {
          label: 'Explore Services',
          url: '/services',
          variant: 'outline',
          isVisible: true,
        },
        surface: 'ivory',
        spacing: 'default',
        isVisible: true,
        sortOrder: 1,
      },
      {
        __component: 'sections.cta-banner',
        eyebrow: 'Technical Advisory',
        heading: 'Want Help Applying These Patterns to Your Stack?',
        body: 'Request an assessment or discuss your architecture constraints with our engineering team.',
        variant: 'footer_cta',
        primaryCta: {
          label: 'Get a Quote',
          url: '/contact/get-quote',
          variant: 'primary',
          isVisible: true,
        },
        secondaryCta: {
          label: 'Request Assessment',
          url: '/contact/request-assessment',
          variant: 'outline',
          isVisible: true,
        },
        surface: 'navy',
        spacing: 'default',
        isVisible: true,
        sortOrder: 99,
      },
    ],
  });

  const catCloud = await ensureTaxonomyEntry(strapi, 'api::category.category', 'cloud-and-infrastructure', {
    name: 'Cloud & Infrastructure',
    description: 'Migration sequencing, hybrid architecture, IaC, and DevOps reliability.',
    order: 1,
  });
  const catAi = await ensureTaxonomyEntry(strapi, 'api::category.category', 'ai-and-automation', {
    name: 'AI & Automation',
    description: 'Workflow orchestration, evaluation harnesses, and governed model integration.',
    order: 2,
  });
  const catSw = await ensureTaxonomyEntry(strapi, 'api::category.category', 'software-architecture', {
    name: 'Software Architecture',
    description: 'TypeScript web engineering, modular refactoring, and application maintainability.',
    order: 3,
  });
  const catData = await ensureTaxonomyEntry(strapi, 'api::category.category', 'data-platforms', {
    name: 'Data Platforms',
    description: 'Pipeline validation, SQL marts, KPI definitions, and reporting clarity.',
    order: 4,
  });

  const tagMigration = await ensureTaxonomyEntry(strapi, 'api::tag.tag', 'cloud-migration', { name: 'Cloud Migration' });
  const tagDevops = await ensureTaxonomyEntry(strapi, 'api::tag.tag', 'devops', { name: 'DevOps' });
  const tagAiGov = await ensureTaxonomyEntry(strapi, 'api::tag.tag', 'ai-governance', { name: 'AI Governance' });
  const tagModern = await ensureTaxonomyEntry(strapi, 'api::tag.tag', 'modernization', { name: 'Modernization' });
  const tagDataEng = await ensureTaxonomyEntry(strapi, 'api::tag.tag', 'data-engineering', { name: 'Data Engineering' });
  const tagSecurity = await ensureTaxonomyEntry(strapi, 'api::tag.tag', 'security', { name: 'Security' });

  const authorEditorial = await ensureTaxonomyEntry(strapi, 'api::author.author', 'navosys-editorial', {
    name: 'NAVOSYS Engineering Editorial',
    roleTitle: 'Systems Architecture & Delivery Group',
    bio: 'Shared architectural notes authored by NAVOSYS cloud, software, automation, and data engineering practitioners.',
    isEditorialTeam: true,
  });
  const authorArchitecture = await ensureTaxonomyEntry(strapi, 'api::author.author', 'navosys-architecture-group', {
    name: 'NAVOSYS Architecture & Security Practice',
    roleTitle: 'Cloud, Security & Modernization Practice',
    bio: 'Technical guidance on infrastructure baselines, least-privilege design, and resilient migration workflows.',
    isEditorialTeam: true,
  });

  const art1 = await ensurePublishedCollectionEntry(
    strapi,
    'api::article.article',
    '/insights',
    'phased-cloud-migration-checklists',
    {
      title: 'Structuring Cloud Migrations in Bounded, Rehearsed Waves',
      excerpt:
        'Why big-bang lift-and-shift weekend cutovers amplify operational risk—and how wave sequencing, IaC landing zones, and explicit rollback checkpoints keep production stable.',
      content: `## Start With Dependencies, Not Target Instance Sizes\n\nCloud migration schedules slip most often when network dependencies, scheduled batch jobs, and stateful database locks are discovered mid-cutover rather than mapped up front.\n\n## Build the Landing Zone via Code Before Moving Traffic\n\nEstablish IAM boundaries, VPC segmentation, loopback database policies, TLS termination, and centralized log capture as repeatable Infrastructure-as-Code modules.\n\n- Inventory application-to-database latency requirements prior to choosing multi-region topologies.\n- Rehearse database replication and rollback timing in staging under production-like dataset sizes.\n- Decommission legacy hosts only after monitoring confirms sustained error-free parity.\n\n### Practical Exit Criteria per Migration Wave\n\nTreat each wave as done only when health checks, backup restore drills, and runbook handoffs pass verification.`,
      featuredImage: cloudVisual?.id ?? null,
      featuredImageAlt:
        'Swiss architectural diagram showing phased cloud migration waves and infrastructure checkpoints',
      publishedDate: '2026-11-10',
      readingTimeMinutes: 6,
      category: catCloud,
      tags: [tagMigration, tagDevops, tagSecurity],
      author: authorArchitecture,
      isFeatured: true,
      isIndexable: true,
      primaryCta: {
        label: 'Request Cloud Assessment',
        url: '/contact/request-assessment?assessment=cloud-readiness',
        variant: 'primary',
        isVisible: true,
      },
      secondaryCta: {
        label: 'Explore Cloud Migration',
        url: '/services/cloud-migration',
        variant: 'outline',
        isVisible: true,
      },
      seo: {
        metaTitle: 'Structuring Cloud Migrations in Bounded Waves | NAVOSYS Insights',
        metaDescription:
          'How IaC landing zones, wave sequencing, and rehearsed rollback runbooks reduce cloud migration risk.',
        ogImage: cloudVisual?.id ?? null,
        noIndex: false,
        noFollow: false,
        structuredDataType: 'WebPage',
      },
    }
  );

  const art2 = await ensurePublishedCollectionEntry(
    strapi,
    'api::article.article',
    '/insights',
    'deterministic-automation-vs-ai-agents',
    {
      title: 'When to Choose Deterministic Workflows Over Autonomous AI Agents',
      excerpt:
        'Most operational bottlenecks yield faster and more reliably to deterministic integration pipelines—reserving AI strictly for unstructured triage under explicit guardrails.',
      content: `## Separate Deterministic Plumbing From Unstructured Judgment\n\nTeams frequently reach for multi-step AI agents to handle tasks that are purely structured record synchronization across ERP, CRM, and invoicing tools.\n\n## Where Deterministic Code Wins Permanently\n\n- Fixed business rules, permission validations, and approval routing need repeatable execution without stochastic variance.\n- Idempotent message queues, exponential retries, and dead-letter exception alerts cost fractions of continuous token inference.\n\n## Where Scoped AI Adds Genuine Leverage\n\nApply language models narrowly inside schema-validated extraction, policy-referenced triage drafts, and permission-scoped knowledge lookup (RAG)—always keeping transactional ERP or ledger writes behind validation and human confirmation.`,
      featuredImage: engVisual?.id ?? null,
      featuredImageAlt:
        'Editorial geometric illustration of modular application architecture and data governance layers',
      publishedDate: '2026-11-14',
      readingTimeMinutes: 5,
      category: catAi,
      tags: [tagAiGov],
      author: authorEditorial,
      isFeatured: true,
      isIndexable: true,
      primaryCta: {
        label: 'Book AI Consultation',
        url: '/contact/book-consultation?service=ai-and-automation',
        variant: 'primary',
        isVisible: true,
      },
      secondaryCta: {
        label: 'Explore AI & Automation',
        url: '/services/ai-and-automation',
        variant: 'outline',
        isVisible: true,
      },
      seo: {
        metaTitle: 'Deterministic Workflows vs. AI Agents | NAVOSYS Insights',
        metaDescription:
          'An engineering decision framework balancing deterministic process automation against human-supervised AI agents.',
        ogImage: engVisual?.id ?? null,
        noIndex: false,
        noFollow: false,
        structuredDataType: 'WebPage',
      },
    }
  );

  const art3 = await ensurePublishedCollectionEntry(
    strapi,
    'api::article.article',
    '/insights',
    'incremental-application-modernization-strangler',
    {
      title: 'Modernizing Legacy Applications Incrementally With Strangler Boundaries',
      excerpt:
        'Replacing working business software from scratch stalls when undocumented edge cases pile up. Learn how contract tests and reverse-proxy routing keep delivery predictable.',
      content: `## Why Wholesale Rewrites Often Stall\n\nOld monoliths encode years of edge-case regulatory fixes, customer exceptions, and reporting assumptions rarely documented outside the code itself.\n\n## Establish Safety Rails First\n\n- Wrap critical API endpoints and calculations in automated contract tests before touching internal code.\n- Route individual domains through a strangler reverse proxy cleanly so modernized modules earn real production traffic safely.\n\n### Prioritize High-Friction Modules\n\nStart with authentication hygiene, heavy administrative queues, or shared reporting schemas before extracting deeper domain logic.`,
      featuredImage: engVisual?.id ?? null,
      featuredImageAlt:
        'Editorial geometric illustration of modular application architecture and data governance layers',
      publishedDate: '2026-11-18',
      readingTimeMinutes: 6,
      category: catSw,
      tags: [tagModern],
      author: authorEditorial,
      isFeatured: true,
      isIndexable: true,
      primaryCta: {
        label: 'Get a Quote',
        url: '/contact/get-quote?service=application-modernization',
        variant: 'primary',
        isVisible: true,
      },
      secondaryCta: {
        label: 'Explore Modernization',
        url: '/services/application-modernization',
        variant: 'outline',
        isVisible: true,
      },
      seo: {
        metaTitle: 'Incremental Application Modernization Guide | NAVOSYS Insights',
        metaDescription:
          'How strangler routing, contract tests, and phased decoupling reduce software modernization risk.',
        ogImage: engVisual?.id ?? null,
        noIndex: false,
        noFollow: false,
        structuredDataType: 'WebPage',
      },
    }
  );

  const art4 = await ensurePublishedCollectionEntry(
    strapi,
    'api::article.article',
    '/insights',
    'single-source-kpi-governance-postgresql',
    {
      title: 'Eliminating Metric Drift Before Building Executive BI Dashboards',
      excerpt:
        'When Finance and Operations report different numbers from the same source tables, the fix belongs in governed SQL semantic layers rather than another chart widget.',
      content: `## Visual Dashboards Cannot Fix Conflicting Metric Logic\n\nEmbedding distinct SQL formulas directly inside disconnected spreadsheets or chart panels guarantees drift as edge cases multiply.\n\n## Codify Definitions Inside Versioned SQL Marts\n\n- Store core entity transformations, currency/tax rules, and window boundaries in tested database views.\n- Add automated schema, uniqueness, and freshness checks before downstream BI tools refresh.\n\n### Start Pragmatically With Existing PostgreSQL Read Replicas\n\nMost mid-market teams gain speed and clarity on indexed analytical views long before adopting complex distributed compute engines.`,
      featuredImage: engVisual?.id ?? null,
      featuredImageAlt:
        'Editorial geometric illustration of modular application architecture and data governance layers',
      publishedDate: '2026-11-21',
      readingTimeMinutes: 5,
      category: catData,
      tags: [tagDataEng],
      author: authorEditorial,
      isFeatured: false,
      isIndexable: true,
      primaryCta: {
        label: 'Get a Quote',
        url: '/contact/get-quote?service=business-intelligence',
        variant: 'primary',
        isVisible: true,
      },
      secondaryCta: {
        label: 'Explore Data & Analytics',
        url: '/services/data-and-analytics',
        variant: 'outline',
        isVisible: true,
      },
      seo: {
        metaTitle: 'Single-Source KPI Governance on PostgreSQL | NAVOSYS Insights',
        metaDescription:
          'Why versioned SQL data marts and quality assertions create dependable BI reporting.',
        ogImage: engVisual?.id ?? null,
        noIndex: false,
        noFollow: false,
        structuredDataType: 'WebPage',
      },
    }
  );

  const art5 = await ensurePublishedCollectionEntry(
    strapi,
    'api::article.article',
    '/insights',
    'security-first-architecture-mid-market',
    {
      title: 'Security Baselines Every Growing Platform Needs Before Scale',
      excerpt:
        'Practical controls—private database binding, server-only secrets, rate limiting, strict input schemas, and least-privilege API roles—that keep operational platforms resilient.',
      content: `## Security Hygiene Belongs in Daily Architecture\n\nSecurity retrofits late in development cost exponentially more than building sane defaults from day one.\n\n## Five Non-Negotiable Baseline Controls\n\n- Bind transactional databases to private networks or loopback interfaces rather than open public ports.\n- Keep privileged CMS/CRM API tokens strictly inside server route handlers—never in browser bundles.\n- Enforce strict validation, honeypot/rate limiting, and safe authorization guards across every API endpoint.\n- Apply CSP, secure transport headers, and role-based read-only defaults for public content schemas.`,
      featuredImage: cloudVisual?.id ?? null,
      featuredImageAlt:
        'Swiss architectural diagram showing phased cloud migration waves and infrastructure checkpoints',
      publishedDate: '2026-11-24',
      readingTimeMinutes: 5,
      category: catCloud,
      tags: [tagSecurity, tagDevops],
      author: authorArchitecture,
      isFeatured: false,
      isIndexable: true,
      primaryCta: {
        label: 'Request Assessment',
        url: '/contact/request-assessment?assessment=security-readiness',
        variant: 'primary',
        isVisible: true,
      },
      secondaryCta: {
        label: 'Explore Cloud & IT',
        url: '/services/cloud-and-it',
        variant: 'outline',
        isVisible: true,
      },
      seo: {
        metaTitle: 'Security Baselines for Enterprise Platforms | NAVOSYS Insights',
        metaDescription:
          'Essential least-privilege, secret hygiene, network isolation, and API protection defaults.',
        ogImage: cloudVisual?.id ?? null,
        noIndex: false,
        noFollow: false,
        structuredDataType: 'WebPage',
      },
    }
  );

  const linkArticle = async (
    articleId: string,
    relatedArticleIds: string[],
    serviceSlugs: string[],
    industrySlugs: string[]
  ) => {
    await ensurePublishedRelationField(
      strapi,
      'api::article.article',
      articleId,
      'relatedArticles',
      relatedArticleIds
    );
    const svcIds = await findPublishedIdsBySlugs(strapi, 'api::service.service', serviceSlugs);
    await ensurePublishedRelationField(
      strapi,
      'api::article.article',
      articleId,
      'relatedServices',
      svcIds
    );
    const indIds = await findPublishedIdsBySlugs(strapi, 'api::industry.industry', industrySlugs);
    await ensurePublishedRelationField(
      strapi,
      'api::article.article',
      articleId,
      'relatedIndustries',
      indIds
    );
  };

  await linkArticle(art1, [art5, art3], ['cloud-migration', 'infrastructure-and-devops'], ['financial-services', 'manufacturing']);
  await linkArticle(art2, [art4, art5], ['ai-agents', 'business-process-automation', 'ai-integration'], ['healthcare', 'logistics-and-supply-chain']);
  await linkArticle(art3, [art1, art5], ['application-modernization', 'enterprise-applications'], ['retail-and-ecommerce', 'manufacturing']);
  await linkArticle(art4, [art2, art3], ['data-engineering', 'business-intelligence'], ['financial-services', 'professional-services']);
  await linkArticle(art5, [art1, art3], ['cloud-and-it', 'managed-it'], ['financial-services', 'healthcare']);
}
