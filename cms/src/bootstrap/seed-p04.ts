import type { Core } from '@strapi/strapi';
import { ensureSeedMediaAsset } from './media-helper';

const BRAND_ASSETS = [
  {
    folderSegments: ['seed-assets', 'brand'],
    fileName: 'navosys-master-logo.svg',
    mimetype: 'image/svg+xml',
    alternativeText: 'NAVOSYS — Build. Automate. Scale.',
    caption: 'NAVOSYS primary master logo (Horizontal lockup for light surfaces)',
  },
  {
    folderSegments: ['seed-assets', 'brand'],
    fileName: 'navosys-master-logo-dark.svg',
    mimetype: 'image/svg+xml',
    alternativeText: 'NAVOSYS — Build. Automate. Scale.',
    caption: 'NAVOSYS primary master logo (Inverted for dark Deep Navy surfaces)',
  },
  {
    folderSegments: ['seed-assets', 'brand'],
    fileName: 'navosys-mark.svg',
    mimetype: 'image/svg+xml',
    alternativeText: 'NAVOSYS brand mark',
    caption: 'NAVOSYS standalone Dynamic N emblem for light surfaces',
  },
  {
    folderSegments: ['seed-assets', 'brand'],
    fileName: 'navosys-mark-dark.svg',
    mimetype: 'image/svg+xml',
    alternativeText: 'NAVOSYS brand mark',
    caption: 'NAVOSYS standalone Dynamic N emblem (Inverted for dark surfaces)',
  },
  {
    folderSegments: ['seed-assets', 'brand'],
    fileName: 'navosys-favicon.svg',
    mimetype: 'image/svg+xml',
    alternativeText: 'NAVOSYS icon',
    caption: 'NAVOSYS rounded-square Dynamic N app icon and favicon',
  },
] as const;

const LEGACY_LOGO_NAMES = new Set([
  'navosys-logo-light.png',
  'navosys-logo-dark.png',
]);

const LEGACY_FAVICON_NAMES = new Set(['navosys-favicon.png']);

const PUBLIC_READ_ACTIONS = [
  'api::global-setting.global-setting.find',
  'api::navigation-menu.navigation-menu.find',
  'api::navigation-menu.navigation-menu.findOne',
] as const;

async function ensurePublicReadPermissions(strapi: Core.Strapi): Promise<void> {
  const publicRole = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });

  if (!publicRole) {
    return;
  }

  for (const action of PUBLIC_READ_ACTIONS) {
    const existing = await strapi.db
      .query('plugin::users-permissions.permission')
      .findOne({
        where: {
          action,
          role: publicRole.id,
        },
      });

    if (!existing) {
      await strapi.db.query('plugin::users-permissions.permission').create({
        data: {
          action,
          role: publicRole.id,
        },
      });
    }
  }
}

interface UploadedMediaRef {
  id?: number;
  name?: string | null;
}

const DEFAULT_CONVERSION_CONFIG = {
  stickyEnabled: true,
  mobileBarEnabled: true,
  dismissible: true,
  scrollThresholdPx: 320,
  eyebrow: 'Start a Project',
  headline: 'Ready to scope your engineering roadmap?',
  primaryCta: {
    label: 'Get a Quote',
    url: '/contact/get-quote',
    variant: 'primary' as const,
    isVisible: true,
    trackingId: 'sticky-get-quote',
  },
  secondaryCta: {
    label: 'Book a Consultation',
    url: '/contact/book-consultation',
    variant: 'outline' as const,
    isVisible: true,
    trackingId: 'sticky-book-consultation',
  },
  excludedPaths: [
    '/contact',
    '/privacy',
    '/terms',
    '/cookie-policy',
    '/legal',
    '/careers',
  ],
  excludedPageTypes: ['contact', 'legal', 'careers'],
  enableOverviewEndCta: true,
};

async function ensureGlobalSetting(strapi: Core.Strapi): Promise<void> {
  const globalService = strapi.documents('api::global-setting.global-setting');
  const existing = (await globalService.findFirst({
    status: 'published',
    populate: {
      logoLight: true,
      logoDark: true,
      brandMark: true,
      brandMarkDark: true,
      favicon: true,
      primaryCta: true,
      secondaryCta: true,
      conversionConfig: {
        populate: {
          primaryCta: true,
          secondaryCta: true,
        },
      },
    },
  })) as {
    documentId?: string;
    logoLight?: UploadedMediaRef | null;
    logoDark?: UploadedMediaRef | null;
    brandMark?: UploadedMediaRef | null;
    brandMarkDark?: UploadedMediaRef | null;
    favicon?: UploadedMediaRef | null;
    primaryCta?: { id?: number; label?: string; url?: string; variant?: string; isVisible?: boolean; trackingId?: string | null } | null;
    secondaryCta?: { id?: number; label?: string; url?: string; variant?: string; isVisible?: boolean; trackingId?: string | null } | null;
    conversionConfig?: Record<string, unknown> | null;
  } | null;

  const [logoLight, logoDark, brandMark, brandMarkDark, favicon] =
    await Promise.all(
      BRAND_ASSETS.map((asset) =>
        ensureSeedMediaAsset(strapi, {
          folderSegments: [...asset.folderSegments],
          fileName: asset.fileName,
          mimetype: asset.mimetype,
          alternativeText: asset.alternativeText,
          caption: asset.caption,
        })
      )
    );

  if (existing && existing.documentId) {
    const patch: Record<string, unknown> = {};

    if (
      logoLight?.id &&
      (!existing.logoLight ||
        LEGACY_LOGO_NAMES.has(existing.logoLight.name ?? ''))
    ) {
      patch.logoLight = logoLight.id;
    }

    if (
      logoDark?.id &&
      (!existing.logoDark ||
        LEGACY_LOGO_NAMES.has(existing.logoDark.name ?? ''))
    ) {
      patch.logoDark = logoDark.id;
    }

    if (brandMark?.id && !existing.brandMark) {
      patch.brandMark = brandMark.id;
    }

    if (brandMarkDark?.id && !existing.brandMarkDark) {
      patch.brandMarkDark = brandMarkDark.id;
    }

    if (
      favicon?.id &&
      (!existing.favicon ||
        LEGACY_FAVICON_NAMES.has(existing.favicon.name ?? ''))
    ) {
      patch.favicon = favicon.id;
    }

    if (existing.primaryCta && !existing.primaryCta.trackingId) {
      patch.primaryCta = {
        label: existing.primaryCta.label || 'Get a Quote',
        url: existing.primaryCta.url || '/contact/get-quote',
        variant: existing.primaryCta.variant || 'primary',
        isVisible: existing.primaryCta.isVisible ?? true,
        trackingId: 'header-get-quote',
      };
    }

    if (existing.secondaryCta && !existing.secondaryCta.trackingId) {
      patch.secondaryCta = {
        label: existing.secondaryCta.label || 'Book a Consultation',
        url: existing.secondaryCta.url || '/contact/book-consultation',
        variant: existing.secondaryCta.variant || 'outline',
        isVisible: existing.secondaryCta.isVisible ?? true,
        trackingId: 'header-book-consultation',
      };
    }

    if (!existing.conversionConfig) {
      patch.conversionConfig = DEFAULT_CONVERSION_CONFIG;
    }

    if (Object.keys(patch).length > 0) {
      await globalService.update({
        documentId: existing.documentId,
        status: 'published',
        data: patch,
      });
    }
    return;
  }

  await globalService.create({
    status: 'published',
    data: {
      siteName: 'NAVOSYS',
      tagline: "Building What's Next.",
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      logoLight: logoLight?.id ?? null,
      logoDark: logoDark?.id ?? null,
      brandMark: brandMark?.id ?? null,
      brandMarkDark: brandMarkDark?.id ?? null,
      favicon: favicon?.id ?? null,
      announcement: {
        enabled: false,
        text: '',
        ctaLabel: '',
        ctaUrl: '',
        dismissible: true,
      },
      primaryCta: {
        label: 'Get a Quote',
        url: '/contact/get-quote',
        variant: 'primary',
        isVisible: true,
        trackingId: 'header-get-quote',
      },
      secondaryCta: {
        label: 'Book a Consultation',
        url: '/contact/book-consultation',
        variant: 'outline',
        isVisible: true,
        trackingId: 'header-book-consultation',
      },
      conversionConfig: DEFAULT_CONVERSION_CONFIG,
      contactEmail: 'hello@navosys.in',
      contactPhone: '',
      contactLocation: 'India',
      footerSummary:
        'Enterprise Cloud & IT Solutions, AI & Intelligent Automation, Software Engineering, and Data & Analytics.',
      copyrightText: '© 2026 NAVOSYS. All rights reserved.',
      socialLinks: [
        {
          platform: 'email',
          label: 'Email NAVOSYS',
          url: 'mailto:hello@navosys.in',
          order: 1,
        },
      ],
      legalLinks: [
        {
          label: 'Privacy Policy',
          url: '/privacy',
          isExternal: false,
          openInNewTab: false,
        },
        {
          label: 'Terms of Service',
          url: '/terms',
          isExternal: false,
          openInNewTab: false,
        },
        {
          label: 'Cookie Policy',
          url: '/cookie-policy',
          isExternal: false,
          openInNewTab: false,
        },
      ],
      defaultSeoTitle: "NAVOSYS — Building What's Next.",
      defaultSeoDescription:
        'Enterprise technology services across Cloud & IT Solutions, AI & Intelligent Automation, Software Engineering, and Data & Analytics.',
    },
  });
}

async function ensureNavigationMenus(strapi: Core.Strapi): Promise<void> {
  const navService = strapi.documents('api::navigation-menu.navigation-menu');

  const existingHeader = await navService.findMany({
    filters: { key: 'header' },
    status: 'published',
  });

  if (existingHeader.length === 0) {
    await navService.create({
      status: 'published',
      data: {
        title: 'Primary Header Navigation',
        key: 'header',
        items: [
          {
            label: 'Services',
            url: '/services',
            order: 1,
            isVisible: true,
            isExternal: false,
            children: [
              {
                label: 'Cloud & IT Solutions',
                url: '/services/cloud-and-it',
                description: 'Migration, hybrid cloud, managed IT, and DevOps',
                order: 1,
                isVisible: true,
                isExternal: false,
              },
              {
                label: 'AI & Intelligent Automation',
                url: '/services/ai-and-automation',
                description: 'AI agents, business workflows, and integration',
                order: 2,
                isVisible: true,
                isExternal: false,
              },
              {
                label: 'Software Engineering',
                url: '/services/software-engineering',
                description: 'Web, mobile, enterprise apps, and modernization',
                order: 3,
                isVisible: true,
                isExternal: false,
              },
              {
                label: 'Data & Analytics',
                url: '/services/data-and-analytics',
                description: 'Data engineering, BI, and visualization',
                order: 4,
                isVisible: true,
                isExternal: false,
              },
            ],
          },
          {
            label: 'Industries',
            url: '/industries',
            order: 2,
            isVisible: true,
            isExternal: false,
            children: [],
          },
          {
            label: 'Case Studies',
            url: '/case-studies',
            order: 3,
            isVisible: true,
            isExternal: false,
            children: [],
          },
          {
            label: 'Insights',
            url: '/insights',
            order: 4,
            isVisible: true,
            isExternal: false,
            children: [],
          },
          {
            label: 'About',
            url: '/about',
            order: 5,
            isVisible: true,
            isExternal: false,
            children: [
              {
                label: 'About NAVOSYS',
                url: '/about',
                description: 'Mission, values, and enterprise engineering focus',
                order: 1,
                isVisible: true,
                isExternal: false,
              },
              {
                label: 'Our Approach',
                url: '/approach',
                description: 'Discover, Architect, Build, Deploy, Optimize, Manage',
                order: 2,
                isVisible: true,
                isExternal: false,
              },
            ],
          },
          {
            label: 'Contact',
            url: '/contact',
            order: 6,
            isVisible: true,
            isExternal: false,
            children: [],
          },
        ],
        footerColumns: [],
      },
    });
  }

  const existingFooter = await navService.findMany({
    filters: { key: 'footer' },
    status: 'published',
  });

  if (existingFooter.length === 0) {
    await navService.create({
      status: 'published',
      data: {
        title: 'Primary Footer Navigation',
        key: 'footer',
        items: [],
        footerColumns: [
          {
            title: 'Services',
            order: 1,
            isVisible: true,
            links: [
              {
                label: 'Services Overview',
                url: '/services',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'Cloud & IT Solutions',
                url: '/services/cloud-and-it',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'AI & Intelligent Automation',
                url: '/services/ai-and-automation',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'Software Engineering',
                url: '/services/software-engineering',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'Data & Analytics',
                url: '/services/data-and-analytics',
                isExternal: false,
                openInNewTab: false,
              },
            ],
          },
          {
            title: 'Company',
            order: 2,
            isVisible: true,
            links: [
              {
                label: 'About NAVOSYS',
                url: '/about',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'Our Approach',
                url: '/approach',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'Industries',
                url: '/industries',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'Case Studies',
                url: '/case-studies',
                isExternal: false,
                openInNewTab: false,
              },
            ],
          },
          {
            title: 'Resources & Contact',
            order: 3,
            isVisible: true,
            links: [
              {
                label: 'Insights',
                url: '/insights',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'FAQ',
                url: '/faq',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'Get a Quote',
                url: '/contact/get-quote',
                isExternal: false,
                openInNewTab: false,
              },
              {
                label: 'Book a Consultation',
                url: '/contact/book-consultation',
                isExternal: false,
                openInNewTab: false,
              },
            ],
          },
        ],
      },
    });
  }
}

export async function seedGlobalLayout(strapi: Core.Strapi): Promise<void> {
  await ensurePublicReadPermissions(strapi);
  await ensureGlobalSetting(strapi);
  await ensureNavigationMenus(strapi);
}
