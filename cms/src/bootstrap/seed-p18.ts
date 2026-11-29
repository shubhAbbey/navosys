import type { Core } from '@strapi/strapi';
import { ensurePublishedPageEntry } from './collection-seed-helper';

/**
 * Phase 18 bootstrap seed:
 * Ensures dedicated legal and careers pages exist in Strapi with non-promotional
 * informational structures (zero sales/quote CTA clutter and clean compliance metadata).
 */
export async function seedConversionAudit(strapi: Core.Strapi): Promise<void> {
  await ensurePublishedPageEntry(strapi, '/privacy', {
    title: 'Privacy Policy',
    slug: 'privacy',
    pageType: 'legal',
    summary:
      'How NAVOSYS collects, processes, and safeguards inquiry details submitted through this website.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Privacy Policy | NAVOSYS',
      metaDescription:
        'Privacy practices governing website telemetry and consultation or quote inquiry submissions at NAVOSYS.',
      noIndex: false,
      noFollow: false,
      structuredDataType: 'WebPage',
    },
    sections: [
      {
        __component: 'sections.rich-text',
        eyebrow: 'Legal & Governance',
        heading: 'NAVOSYS Privacy Policy',
        content: [
          'NAVOSYS processes business contact information solely to respond to submitted engineering inquiries, consultation requests, and technical scope assessments.',
          'We do not sell personal contact records or share inquiry briefs with unauthorized third-party brokers.',
          'You may request access, correction, or deletion of submitted contact information at any time by writing to hello@navosys.in.',
        ].join('\n\n'),
        surface: 'ivory',
        spacing: 'default',
        sortOrder: 1,
      },
    ],
  });

  await ensurePublishedPageEntry(strapi, '/terms', {
    title: 'Terms of Service',
    slug: 'terms',
    pageType: 'legal',
    summary:
      'Terms governing access to NAVOSYS informational materials, technical architecture briefs, and inquiry channels.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Terms of Service | NAVOSYS',
      metaDescription:
        'Terms and conditions governing use of NAVOSYS informational website pages and technical blueprint publications.',
      noIndex: false,
      noFollow: false,
      structuredDataType: 'WebPage',
    },
    sections: [
      {
        __component: 'sections.rich-text',
        eyebrow: 'Legal & Governance',
        heading: 'NAVOSYS Terms of Service',
        content: [
          'Content published across NAVOSYS pages, service specifications, and conceptual case studies is provided for architectural planning and evaluation purposes.',
          'Formal delivery timelines, commercial commitments, and service level agreements are governed exclusively by executed Master Services Agreements and Statements of Work.',
          'All trademarks, brand assets, and editorial materials remain the property of NAVOSYS unless expressly noted otherwise.',
        ].join('\n\n'),
        surface: 'ivory',
        spacing: 'default',
        sortOrder: 1,
      },
    ],
  });

  await ensurePublishedPageEntry(strapi, '/cookie-policy', {
    title: 'Cookie Policy',
    slug: 'cookie-policy',
    pageType: 'legal',
    summary:
      'Essential session preferences and dismissible interface controls used on the NAVOSYS platform.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Cookie Policy | NAVOSYS',
      metaDescription:
        'Details regarding essential browser storage and session preferences used by the NAVOSYS website.',
      noIndex: false,
      noFollow: false,
      structuredDataType: 'WebPage',
    },
    sections: [
      {
        __component: 'sections.rich-text',
        eyebrow: 'Legal & Governance',
        heading: 'NAVOSYS Cookie Policy',
        content: [
          'NAVOSYS uses minimal essential browser storage to preserve preview session state and UI dismissal choices during your visit.',
          'You can clear or restrict browser storage at any time through standard browser privacy controls without impacting access to published technical documentation.',
        ].join('\n\n'),
        surface: 'ivory',
        spacing: 'default',
        sortOrder: 1,
      },
    ],
  });

  await ensurePublishedPageEntry(strapi, '/careers', {
    title: 'Careers at NAVOSYS',
    slug: 'careers',
    pageType: 'careers',
    summary:
      'Engineering craft across cloud platforms, applied AI systems, full-stack software delivery, and analytics foundations.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Careers | NAVOSYS',
      metaDescription:
        'Explore how NAVOSYS engineers build reliable cloud, software, data, and AI platforms.',
      noIndex: false,
      noFollow: false,
      structuredDataType: 'WebPage',
    },
    sections: [
      {
        __component: 'sections.hero',
        eyebrow: 'Engineering Culture',
        heading: 'Build Durable Software & Cloud Platforms',
        subheading:
          'We value clear architecture, disciplined verification, and senior engineering ownership across every delivery engagement.',
        surface: 'ivory',
        spacing: 'default',
        sortOrder: 1,
      },
      {
        __component: 'sections.rich-text',
        eyebrow: 'Working With Us',
        heading: 'How Our Teams Operate',
        content: [
          'NAVOSYS teams work in focused, collaborative engineering pods spanning platform reliability, application architecture, and applied automation.',
          'For role inquiries or engineering collaborations, write directly to hello@navosys.in with your area of specialization.',
        ].join('\n\n'),
        surface: 'sand',
        spacing: 'default',
        sortOrder: 2,
      },
    ],
  });

  strapi.log.info(
    'Phase 18 conversion audit seed completed: legal (/privacy, /terms, /cookie-policy) and /careers ensured.'
  );
}
