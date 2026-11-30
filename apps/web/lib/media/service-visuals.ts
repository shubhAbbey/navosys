import type {
  CmsGalleryItem,
  CmsMedia,
  CmsServiceSummary,
  ServicePillar,
} from "@/types/cms";

interface ServiceVisualPreset {
  url: string;
  width: number;
  height: number;
  title: string;
  alt: string;
  caption: string;
}

const SERVICE_VISUAL_CATALOG: Record<string, ServiceVisualPreset> = {
  "cloud-architecture": {
    url: "/images/services/navosys-cloud-architecture.png",
    width: 1200,
    height: 896,
    title: "Cloud Landing Zone Architecture",
    alt: "Minimal geometric illustration of enterprise cloud architecture and interconnected infrastructure nodes",
    caption:
      "Multi-zone cloud landing zones with isolated network tiers and resilient storage layers.",
  },
  "cloud-readiness-audit": {
    url: "/images/services/navosys-cloud-readiness-audit.jpg",
    width: 1376,
    height: 768,
    title: "Readiness & Wave Sequencing",
    alt: "Isometric architectural blueprint showing ascending modular cloud migration tiers and dependency mapping",
    caption:
      "Dependency inventory and sequenced workload migration tiers designed for zero-surprise cutovers.",
  },
  "hybrid-network-topology": {
    url: "/images/services/navosys-hybrid-network-topology.jpg",
    width: 1376,
    height: 768,
    title: "Hybrid Mesh Connectivity",
    alt: "Architectural illustration of private server clusters linked via encrypted mesh conduits to distributed cloud nodes",
    caption:
      "Encrypted hybrid connectivity bridging on-premise systems with distributed cloud clusters.",
  },
  "devops-operations": {
    url: "/images/services/navosys-devops-operations.png",
    width: 1200,
    height: 896,
    title: "Automated Infrastructure & Telemetry",
    alt: "Architectural illustration of automated infrastructure pipelines and managed IT reliability operations",
    caption:
      "Infrastructure-as-Code delivery pipelines paired with proactive health telemetry and hardening.",
  },
  "ai-automation-architecture": {
    url: "/images/services/navosys-ai-automation-architecture.png",
    width: 1200,
    height: 896,
    title: "Governed AI Gateway",
    alt: "Minimal geometric illustration of structured enterprise AI integration gateways and governed system layers",
    caption:
      "Schema-validated AI model gateways with deterministic audit logging and role guardrails.",
  },
  "ai-agents-orchestration": {
    url: "/images/services/navosys-ai-agents-orchestration.jpg",
    width: 1376,
    height: 768,
    title: "Multi-Agent Oversight Loop",
    alt: "3D architectural illustration of frosted glass orchestration panels and central human-in-the-loop verification node",
    caption:
      "Tool-calling AI agents anchored by explicit permission boundaries and human approval checkpoints.",
  },
  "ai-rag-knowledge": {
    url: "/images/services/navosys-ai-rag-knowledge.jpg",
    width: 1376,
    height: 768,
    title: "Enterprise Knowledge Retrieval",
    alt: "Isometric crystalline database tiers connected through semantic retrieval pipelines to AI endpoints",
    caption:
      "Permission-aware RAG pipelines grounding language models in verified enterprise records.",
  },
  "workflow-orchestration": {
    url: "/images/services/navosys-workflow-orchestration.png",
    width: 1200,
    height: 896,
    title: "Deterministic Process Orchestration",
    alt: "Architectural illustration of automated business process steps and human-reviewed workflow gates",
    caption:
      "Event-driven process orchestration replacing manual handoffs with retry-safe execution.",
  },
  "software-engineering": {
    url: "/images/services/navosys-software-engineering.png",
    width: 1200,
    height: 896,
    title: "Full-Stack Product Architecture",
    alt: "Minimal architectural blueprint showing layered web, mobile, and modular API software components",
    caption:
      "Server-first TypeScript platforms engineered for speed, accessibility, and long-term maintainability.",
  },
  "web-mobile-platforms": {
    url: "/images/services/navosys-web-mobile-platforms.jpg",
    width: 1376,
    height: 768,
    title: "Responsive Web & Mobile Interfaces",
    alt: "Minimalist showcase of layered enterprise web workspace glass panels beside a precision mobile application frame",
    caption:
      "Cohesive customer portals and mobile experiences sharing strict API contracts and design tokens.",
  },
  "enterprise-api-platform": {
    url: "/images/services/navosys-enterprise-api-platform.jpg",
    width: 1376,
    height: 768,
    title: "Modular API & Data Persistence",
    alt: "Isometric architectural illustration of API gateway portals, microservices blocks, and relational database clusters",
    caption:
      "Resilient service boundaries, rate-limited gateways, and transactional PostgreSQL cores.",
  },
  "application-modernization": {
    url: "/images/services/navosys-application-modernization.png",
    width: 1200,
    height: 896,
    title: "Incremental System Modernization",
    alt: "Editorial geometric illustration of incremental monolith-to-modular software modernization",
    caption:
      "Strangler-fig modernization paths upgrading legacy cores without disrupting live operations.",
  },
  "data-engineering": {
    url: "/images/services/navosys-data-engineering.png",
    width: 1200,
    height: 896,
    title: "Idempotent Ingestion Pipelines",
    alt: "Minimal architectural diagram showing clean data ingestion streams entering validated warehouse layers",
    caption:
      "Observable ETL/ELT jobs delivering schema-validated operational data with zero silent drift.",
  },
  "data-lakehouse-flow": {
    url: "/images/services/navosys-data-lakehouse-flow.jpg",
    width: 1376,
    height: 768,
    title: "Streaming Warehouse Architecture",
    alt: "3D architectural conduits streaming telemetry into layered analytical SQL warehouse tiers",
    caption:
      "Unified batch and event streaming pipelines feeding curated analytical marts.",
  },
  "bi-visualization": {
    url: "/images/services/navosys-bi-visualization.png",
    width: 1200,
    height: 896,
    title: "Governed Semantic Metrics",
    alt: "Flat architectural editorial graphic depicting analytical charts and executive reporting modules",
    caption:
      "Shared KPI definitions and row-level reporting views aligning leadership and operations.",
  },
  "executive-analytics-ui": {
    url: "/images/services/navosys-executive-analytics-ui.jpg",
    width: 1376,
    height: 768,
    title: "Executive & Embedded Telemetry",
    alt: "Floating frosted-glass executive analytics panels displaying smooth trend waveforms and KPI gauges",
    caption:
      "High-clarity executive scorecards and embedded customer telemetry built for rapid comprehension.",
  },
};

const SLUG_TO_HERO_PRESET: Record<string, keyof typeof SERVICE_VISUAL_CATALOG> = {
  "cloud-and-it": "cloud-architecture",
  "cloud-migration": "cloud-architecture",
  "cloud-readiness-assessment": "cloud-readiness-audit",
  "hybrid-cloud": "hybrid-network-topology",
  "infrastructure-and-devops": "devops-operations",
  "managed-it": "devops-operations",
  "it-modernization": "application-modernization",
  "ai-and-automation": "ai-automation-architecture",
  "ai-agents": "ai-agents-orchestration",
  "business-process-automation": "workflow-orchestration",
  "ai-integration": "ai-rag-knowledge",
  "software-engineering": "software-engineering",
  "web-development": "web-mobile-platforms",
  "mobile-app-development": "web-mobile-platforms",
  "enterprise-applications": "enterprise-api-platform",
  "software-maintenance-and-support": "devops-operations",
  "application-modernization": "application-modernization",
  "technical-advisory": "enterprise-api-platform",
  "data-and-analytics": "data-lakehouse-flow",
  "data-engineering": "data-engineering",
  "business-intelligence": "bi-visualization",
  "data-visualization": "executive-analytics-ui",
};

const PILLAR_GALLERY_KEYS: Record<
  ServicePillar,
  Array<keyof typeof SERVICE_VISUAL_CATALOG>
> = {
  "cloud-and-it": [
    "cloud-readiness-audit",
    "hybrid-network-topology",
    "devops-operations",
    "cloud-architecture",
  ],
  "ai-and-automation": [
    "ai-agents-orchestration",
    "ai-rag-knowledge",
    "workflow-orchestration",
    "ai-automation-architecture",
  ],
  "software-engineering": [
    "web-mobile-platforms",
    "enterprise-api-platform",
    "application-modernization",
    "software-engineering",
  ],
  "data-and-analytics": [
    "data-lakehouse-flow",
    "executive-analytics-ui",
    "data-engineering",
    "bi-visualization",
  ],
};

function toCmsMedia(preset: ServiceVisualPreset): CmsMedia {
  return {
    url: preset.url,
    alternativeText: preset.alt,
    caption: preset.caption,
    width: preset.width,
    height: preset.height,
  };
}

/**
 * Returns the Strapi featured image when present, or a curated Mist Blue high-res
 * fallback matched to the service slug/pillar so every service page and card has rich imagery.
 */
export function resolveServiceHeroVisual(
  service: Pick<
    CmsServiceSummary,
    "slug" | "pillar" | "title" | "featuredImage" | "featuredImageAlt"
  >
): { media: CmsMedia; alt: string } {
  if (service.featuredImage?.url) {
    return {
      media: service.featuredImage,
      alt:
        service.featuredImageAlt ||
        service.featuredImage.alternativeText ||
        service.title,
    };
  }

  const presetKey =
    SLUG_TO_HERO_PRESET[service.slug] ?? PILLAR_GALLERY_KEYS[service.pillar][0];
  const preset = SERVICE_VISUAL_CATALOG[presetKey];

  return {
    media: toCmsMedia(preset),
    alt: service.featuredImageAlt || `${service.title} — ${preset.alt}`,
  };
}

/**
 * Selects three complementary architectural visuals for a service detail page's
 * below-the-fold showcase gallery, prioritizing assets distinct from the hero visual.
 */
export function resolveServiceGalleryItems(
  service: Pick<CmsServiceSummary, "slug" | "pillar" | "title" | "featuredImage">
): CmsGalleryItem[] {
  const heroPresetKey = SLUG_TO_HERO_PRESET[service.slug];
  const heroUrl = service.featuredImage?.url ?? "";
  const candidates = PILLAR_GALLERY_KEYS[service.pillar];

  const filtered = candidates.filter((key) => {
    const preset = SERVICE_VISUAL_CATALOG[key];
    return key !== heroPresetKey && !heroUrl.endsWith(pathBasename(preset.url));
  });

  const selectedKeys = (filtered.length >= 3 ? filtered : candidates).slice(
    0,
    3
  );

  return selectedKeys.map((key, idx) => {
    const preset = SERVICE_VISUAL_CATALOG[key];
    return {
      image: toCmsMedia(preset),
      altOverride: `${service.title} ${preset.title} — ${preset.alt}`,
      caption: `${preset.title}: ${preset.caption}`,
      order: idx + 1,
    };
  });
}

function pathBasename(url: string): string {
  const parts = url.split("/");
  return parts[parts.length - 1] || url;
}
