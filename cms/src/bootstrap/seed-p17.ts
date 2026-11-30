import type { Core } from '@strapi/strapi';
import {
  ensurePublicReadPermissions,
  ensurePublishedPageEntry,
} from './collection-seed-helper';
import { ensureSeedMediaAsset } from './media-helper';

// NOTE: Never grant public permissions to api::lead.lead (restricted storage only)
const PUBLIC_FORM_DEFINITION_ACTIONS = [
  'api::form-definition.form-definition.find',
  'api::form-definition.form-definition.findOne',
] as const;

async function ensureFormDefinition(
  strapi: Core.Strapi,
  formKind: 'contact' | 'quote' | 'consultation' | 'assessment',
  data: Record<string, unknown>
): Promise<void> {
  const docs = strapi.documents('api::form-definition.form-definition') as unknown as {
    findMany: (p?: Record<string, unknown>) => Promise<
      Array<{ documentId: string; fieldsConfig?: Array<{ name?: string }> }>
    >;
    create: (p: Record<string, unknown>) => Promise<unknown>;
    update: (p: Record<string, unknown>) => Promise<unknown>;
  };

  const existing = await docs.findMany({
    filters: { formKind },
    status: 'published',
  });

  if (existing.length > 0) {
    const current = existing[0];
    const hasPhoneField =
      Array.isArray(current.fieldsConfig) &&
      current.fieldsConfig.some((field) => field.name === 'phone');
    if (!hasPhoneField && current.documentId) {
      await docs.update({
        documentId: current.documentId,
        status: 'published',
        data: {
          fieldsConfig: data.fieldsConfig,
        },
      });
    }
    return;
  }

  await docs.create({
    status: 'published',
    data: {
      ...data,
      formKind,
    },
  });
}

export async function seedContactAndLeadSystem(
  strapi: Core.Strapi
): Promise<void> {
  // Explicitly enforce ZERO public permissions on api::lead.lead
  const publicRole = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });

  if (publicRole) {
    await strapi.db.query('plugin::users-permissions.permission').deleteMany({
      where: {
        role: publicRole.id,
        action: { $startsWith: 'api::lead.lead.' },
      },
    });
  }

  await ensurePublicReadPermissions(strapi, PUBLIC_FORM_DEFINITION_ACTIONS);

  const consultVisual = await ensureSeedMediaAsset(strapi, {
    folderSegments: ['seed-assets', 'contact'],
    fileName: 'navosys-consultation-visual.png',
    alternativeText:
      'Swiss architectural illustration representing technical consultation and architecture discovery',
    caption: 'NAVOSYS Consultation & Assessment Visual',
  });

  await ensureFormDefinition(strapi, 'contact', {
    title: 'General Contact Form',
    slug: 'contact',
    eyebrow: 'Contact NAVOSYS',
    heading: 'Start a Direct Engineering Conversation',
    intro:
      'Share your question, context, or partnership inquiry. Every submission is reviewed directly by our engineering leads.',
    submitLabel: 'Send Inquiry',
    successHeading: 'Inquiry Received',
    successBody:
      'Thank you for contacting NAVOSYS. Your inquiry has been recorded securely and routed for review.',
    privacyConsentText:
      'I agree to allow NAVOSYS to review my submitted contact details solely to respond to this inquiry.',
    fieldsConfig: [
      { name: 'fullName', label: 'Full Name', type: 'text', required: true, placeholder: 'Your full name' },
      { name: 'workEmail', label: 'Work Email', type: 'email', required: true, placeholder: 'you@company.com' },
      { name: 'company', label: 'Organization / Company', type: 'text', required: false, placeholder: 'Company name (optional)' },
      { name: 'phone', label: 'Mobile Number', type: 'tel', required: true, placeholder: 'Enter mobile number' },
      { name: 'serviceInterest', label: 'Area of Interest', type: 'service-select', required: false },
      { name: 'message', label: 'How can we help?', type: 'textarea', required: true, placeholder: 'Briefly describe your goals, systems, or questions...' },
    ],
    selectOptions: {
      timelines: ['Immediate (Within 30 days)', '1–3 Months', '3–6 Months', 'Exploratory'],
    },
  });

  await ensureFormDefinition(strapi, 'quote', {
    title: 'Get a Project Quote Form',
    slug: 'get-quote',
    eyebrow: 'Project Estimate & Scope',
    heading: 'Request a Tailored Engineering Quote',
    intro:
      'Tell us which service, sector constraints, and timeline you are planning so we can prepare an accurate scoped proposal.',
    submitLabel: 'Request Quote',
    successHeading: 'Quote Request Recorded',
    successBody:
      'Thank you. We have logged your project parameters cleanly and will follow up with clarifying scope questions or next-step scheduling.',
    privacyConsentText:
      'I consent to NAVOSYS processing these project scope details to prepare an engineering quote.',
    fieldsConfig: [
      { name: 'fullName', label: 'Full Name', type: 'text', required: true, placeholder: 'Your full name' },
      { name: 'workEmail', label: 'Work Email', type: 'email', required: true, placeholder: 'you@company.com' },
      { name: 'phone', label: 'Mobile Number', type: 'tel', required: true, placeholder: 'Enter mobile number' },
      { name: 'company', label: 'Organization / Company', type: 'text', required: true, placeholder: 'Company or organization name' },
      { name: 'serviceInterest', label: 'Primary Service', type: 'service-select', required: false },
      { name: 'industryInterest', label: 'Industry Context', type: 'industry-select', required: false },
      { name: 'budgetRange', label: 'Estimated Budget Band', type: 'budget-select', required: false },
      { name: 'timeline', label: 'Target Start Timeline', type: 'timeline-select', required: false },
      { name: 'message', label: 'Scope Summary & Objectives', type: 'textarea', required: true, placeholder: 'Outline current systems, deliverables expected, and key constraints...' },
    ],
    selectOptions: {
      budgets: ['Under $15k (Focused Advisory / MVP)', '$15k – $40k', '$40k – $100k', '$100k+', 'Prefer to discuss after discovery'],
      timelines: ['Immediate (Within 30 days)', '1–3 Months', '3–6 Months', 'Planning Next Quarter'],
    },
  });

  await ensureFormDefinition(strapi, 'consultation', {
    title: 'Book a Consultation Form',
    slug: 'book-consultation',
    eyebrow: 'Architecture & Delivery Consultation',
    heading: 'Book an Architecture Consultation',
    intro:
      'Discuss cloud options, automation feasibility, modernization sequencing, or team enablement with an engineering lead.',
    submitLabel: 'Request Consultation',
    successHeading: 'Consultation Request Confirmed',
    successBody:
      'Thank you. Your consultation brief is stored securely and our engineering lead will coordinate a calendar slot by email.',
    privacyConsentText:
      'I agree that NAVOSYS may store and use these details to schedule and prepare for our technical consultation.',
    fieldsConfig: [
      { name: 'fullName', label: 'Full Name', type: 'text', required: true, placeholder: 'Your full name' },
      { name: 'workEmail', label: 'Work Email', type: 'email', required: true, placeholder: 'you@company.com' },
      { name: 'phone', label: 'Mobile Number', type: 'tel', required: true, placeholder: 'Enter mobile number' },
      { name: 'company', label: 'Organization', type: 'text', required: false, placeholder: 'Organization name' },
      { name: 'roleTitle', label: 'Your Role', type: 'text', required: false, placeholder: 'e.g., CTO, Engineering Manager, Operations Lead' },
      { name: 'serviceInterest', label: 'Topic / Service Area', type: 'service-select', required: false },
      { name: 'preferredDate', label: 'Preferred Timeframe / Window', type: 'text', required: false, placeholder: 'e.g., Tue/Thu mornings IST or UTC+0' },
      { name: 'message', label: 'Discussion Agenda', type: 'textarea', required: true, placeholder: 'What architectural decisions or operational bottlenecks would you like to review?' },
    ],
    selectOptions: {
      timelines: ['This Week', 'Next 2 Weeks', 'Flexible'],
    },
  });

  await ensureFormDefinition(strapi, 'assessment', {
    title: 'Request Technical Assessment Form',
    slug: 'request-assessment',
    eyebrow: 'Readiness & Risk Review',
    heading: 'Request a Structured Technical Assessment',
    intro:
      'Establish an objective baseline before migrating workloads, deploying AI automation, or modernizing legacy systems.',
    submitLabel: 'Request Assessment',
    successHeading: 'Assessment Request Logged',
    successBody:
      'Thank you. Your assessment focus has been saved securely and our team will share recommended discovery scope details.',
    privacyConsentText:
      'I agree to share these details so NAVOSYS can scope and follow up on the requested assessment.',
    fieldsConfig: [
      { name: 'fullName', label: 'Full Name', type: 'text', required: true, placeholder: 'Your full name' },
      { name: 'workEmail', label: 'Work Email', type: 'email', required: true, placeholder: 'you@company.com' },
      { name: 'phone', label: 'Mobile Number', type: 'tel', required: true, placeholder: 'Enter mobile number' },
      { name: 'company', label: 'Organization', type: 'text', required: true, placeholder: 'Organization name' },
      { name: 'assessmentFocus', label: 'Assessment Track', type: 'assessment-select', required: true },
      { name: 'serviceInterest', label: 'Related Service Area', type: 'service-select', required: false },
      { name: 'timeline', label: 'Target Assessment Window', type: 'timeline-select', required: false },
      { name: 'message', label: 'Environment Overview & Key Questions', type: 'textarea', required: true, placeholder: 'Describe current infrastructure, codebase age, data sources, or security objectives...' },
    ],
    selectOptions: {
      assessments: [
        { slug: 'cloud-readiness', label: 'Cloud & Architecture Readiness Assessment' },
        { slug: 'hybrid-cloud', label: 'Hybrid Cloud & Networking Assessment' },
        { slug: 'modernization', label: 'IT & Application Modernization Assessment' },
        { slug: 'ai-readiness', label: 'AI & Process Automation Feasibility Review' },
        { slug: 'security-readiness', label: 'Platform Security Baseline Review' },
        { slug: 'data-readiness', label: 'Data Pipeline & BI Readiness Audit' },
      ],
      timelines: ['Immediate (Within 2 weeks)', 'Next 30 Days', 'Next Quarter'],
    },
  });

  await ensurePublishedPageEntry(strapi, '/contact', {
    title: 'Contact NAVOSYS',
    slug: 'contact',
    pageType: 'contact',
    summary:
      'Connect with NAVOSYS to discuss cloud architecture, intelligent automation, software engineering, or data platforms.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Contact NAVOSYS | Enterprise Technology Consulting',
      metaDescription:
        'Reach NAVOSYS for general inquiries, scoped quotes, technical consultations, and readiness assessments.',
      ogImage: consultVisual?.id ?? null,
      noIndex: false,
      noFollow: false,
      structuredDataType: 'ContactPage',
    },
    sections: [
      {
        __component: 'sections.hero',
        eyebrow: 'Contact Us',
        heading: 'Let Us Understand Your Systems and Goals',
        subheading:
          'Choose direct contact below or jump straight to a scoped quote, consultation, or readiness assessment.',
        alignment: 'left',
        surface: 'ivory',
        spacing: 'compact',
        isVisible: true,
        sortOrder: 1,
      },
      {
        __component: 'sections.form-placeholder',
        eyebrow: 'Direct Message',
        heading: 'General Inquiry',
        intro: 'Tell us briefly what you are working on and how our team can support you.',
        formKind: 'contact',
        targetRoute: '/contact',
        ctaLabel: 'Send Inquiry',
        surface: 'sand',
        spacing: 'default',
        isVisible: true,
        sortOrder: 10,
      },
      {
        __component: 'sections.card-grid',
        eyebrow: 'Focused Conversion Paths',
        heading: 'Looking for Something Specific?',
        columns: '3',
        gridKind: 'features',
        items: [
          {
            title: 'Get a Project Quote',
            description: 'Share deliverables, budget range, and timeline for a structured estimate.',
            href: '/contact/get-quote',
            ctaLabel: 'Go to Quote Form',
            order: 1,
          },
          {
            title: 'Book a Consultation',
            description: 'Schedule a live architectural or automation discovery session.',
            href: '/contact/book-consultation',
            ctaLabel: 'Book Consultation',
            order: 2,
          },
          {
            title: 'Request an Assessment',
            description: 'Start with a focused cloud, security, modernization, or AI readiness review.',
            href: '/contact/request-assessment',
            ctaLabel: 'Request Assessment',
            order: 3,
          },
        ],
        surface: 'ivory',
        spacing: 'default',
        isVisible: true,
        sortOrder: 80,
      },
    ],
  });

  const contactParent = await strapi.documents('api::page.page').findMany({
    filters: { fullPath: '/contact' },
    status: 'published',
  });
  const parentDoc = contactParent[0]?.documentId ?? null;

  await ensurePublishedPageEntry(strapi, '/contact/get-quote', {
    title: 'Get a Quote',
    slug: 'get-quote',
    pageType: 'contact',
    parent: parentDoc,
    summary:
      'Submit your project requirements, selected service, and timeline for a clear NAVOSYS engineering estimate.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Get a Quote | NAVOSYS',
      metaDescription:
        'Request a scoped engineering estimate across Cloud & IT, AI Automation, Software Engineering, or Data Analytics.',
      ogImage: consultVisual?.id ?? null,
      noIndex: false,
      noFollow: false,
      structuredDataType: 'ContactPage',
    },
    sections: [
      {
        __component: 'sections.hero',
        eyebrow: 'Project Estimate',
        heading: 'Scope & Quote Request',
        subheading:
          'Provide your target capabilities and constraints below. Preselected services and industries load safely when linked from capability pages.',
        alignment: 'left',
        surface: 'ivory',
        spacing: 'compact',
        isVisible: true,
        sortOrder: 1,
      },
      {
        __component: 'sections.form-placeholder',
        eyebrow: 'Get a Quote',
        heading: 'Project Scope Details',
        formKind: 'quote',
        targetRoute: '/contact/get-quote',
        ctaLabel: 'Request Quote',
        surface: 'sand',
        spacing: 'default',
        isVisible: true,
        sortOrder: 10,
      },
    ],
  });

  await ensurePublishedPageEntry(strapi, '/contact/book-consultation', {
    title: 'Book a Consultation',
    slug: 'book-consultation',
    pageType: 'contact',
    parent: parentDoc,
    summary:
      'Schedule a technical consultation covering cloud architecture, automation feasibility, software modernization, or data platforms.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Book a Consultation | NAVOSYS',
      metaDescription:
        'Schedule a technical discovery and architecture consultation with NAVOSYS engineering leads.',
      ogImage: consultVisual?.id ?? null,
      noIndex: false,
      noFollow: false,
      structuredDataType: 'ContactPage',
    },
    sections: [
      {
        __component: 'sections.hero',
        eyebrow: 'Engineering Consultation',
        heading: 'Book a Technical Discovery Session',
        subheading:
          'Discuss system trade-offs, phasing strategies, and realistic execution paths directly with our practitioners.',
        alignment: 'left',
        surface: 'ivory',
        spacing: 'compact',
        isVisible: true,
        sortOrder: 1,
      },
      {
        __component: 'sections.form-placeholder',
        eyebrow: 'Consultation Request',
        heading: 'Consultation Brief',
        formKind: 'consultation',
        targetRoute: '/contact/book-consultation',
        ctaLabel: 'Request Consultation',
        surface: 'sand',
        spacing: 'default',
        isVisible: true,
        sortOrder: 10,
      },
    ],
  });

  await ensurePublishedPageEntry(strapi, '/contact/request-assessment', {
    title: 'Request an Assessment',
    slug: 'request-assessment',
    pageType: 'contact',
    parent: parentDoc,
    summary:
      'Request a structured Cloud Readiness, Security Baseline, Modernization, AI Feasibility, or Data Audit assessment.',
    showBreadcrumbs: true,
    isIndexable: true,
    seo: {
      metaTitle: 'Request Technical Assessment | NAVOSYS',
      metaDescription:
        'Start with a structured Cloud, Security, Modernization, AI Automation, or Data Readiness assessment.',
      ogImage: consultVisual?.id ?? null,
      noIndex: false,
      noFollow: false,
      structuredDataType: 'ContactPage',
    },
    sections: [
      {
        __component: 'sections.hero',
        eyebrow: 'Readiness & Risk Audit',
        heading: 'Request a Structured Technical Assessment',
        subheading:
          'Start with empirical discovery and documented architecture options before committing full build budget.',
        alignment: 'left',
        surface: 'ivory',
        spacing: 'compact',
        isVisible: true,
        sortOrder: 1,
      },
      {
        __component: 'sections.form-placeholder',
        eyebrow: 'Assessment Scope',
        heading: 'Select Assessment Track',
        formKind: 'assessment',
        targetRoute: '/contact/request-assessment',
        ctaLabel: 'Request Assessment',
        surface: 'sand',
        spacing: 'default',
        isVisible: true,
        sortOrder: 10,
      },
    ],
  });
}
