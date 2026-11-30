import type { CmsFormDefinition, LeadFormKind } from "@/types/cms";
import { fetchStrapi } from "@/lib/strapi/client";

interface StrapiCollectionResponse<T> {
  data: T[];
}

const DEFAULT_FORM_DEFINITIONS: Record<LeadFormKind, CmsFormDefinition> = {
  contact: {
    formKind: "contact",
    title: "General Contact Form",
    slug: "contact",
    eyebrow: "Contact NAVOSYS",
    heading: "Start a Direct Engineering Conversation",
    intro:
      "Share your question or inquiry and our engineering team will follow up directly.",
    submitLabel: "Send Inquiry",
    successHeading: "Inquiry Received",
    successBody:
      "Thank you for contacting NAVOSYS. Your inquiry has been recorded securely.",
    privacyConsentText:
      "I agree to allow NAVOSYS to review my submitted contact details solely to respond to this inquiry.",
    fieldsConfig: [
      { name: "fullName", label: "Full Name", type: "text", required: true },
      { name: "workEmail", label: "Work Email", type: "email", required: true },
      { name: "company", label: "Organization", type: "text", required: false },
      { name: "phone", label: "Mobile Number", type: "tel", required: true, placeholder: "Enter mobile number" },
      { name: "serviceInterest", label: "Area of Interest", type: "service-select", required: false },
      { name: "message", label: "How can we help?", type: "textarea", required: true },
    ],
    selectOptions: { timelines: ["Immediate (Within 30 days)", "1–3 Months", "Exploratory"] },
  },
  quote: {
    formKind: "quote",
    title: "Get a Project Quote Form",
    slug: "get-quote",
    eyebrow: "Project Estimate & Scope",
    heading: "Request a Tailored Engineering Quote",
    intro: "Share deliverables, constraints, and target timeframe.",
    submitLabel: "Request Quote",
    successHeading: "Quote Request Recorded",
    successBody:
      "Thank you. We have logged your scope parameters securely and will respond cleanly.",
    privacyConsentText:
      "I consent to NAVOSYS processing these project details to prepare an engineering quote.",
    fieldsConfig: [
      { name: "fullName", label: "Full Name", type: "text", required: true },
      { name: "workEmail", label: "Work Email", type: "email", required: true },
      { name: "phone", label: "Mobile Number", type: "tel", required: true, placeholder: "Enter mobile number" },
      { name: "company", label: "Organization", type: "text", required: true },
      { name: "serviceInterest", label: "Primary Service", type: "service-select", required: false },
      { name: "industryInterest", label: "Industry Context", type: "industry-select", required: false },
      { name: "budgetRange", label: "Estimated Budget Band", type: "budget-select", required: false },
      { name: "timeline", label: "Target Timeline", type: "timeline-select", required: false },
      { name: "message", label: "Scope Summary & Objectives", type: "textarea", required: true },
    ],
    selectOptions: {
      budgets: ["Under $15k", "$15k – $40k", "$40k – $100k", "$100k+", "Prefer to discuss"],
      timelines: ["Immediate (Within 30 days)", "1–3 Months", "3–6 Months"],
    },
  },
  consultation: {
    formKind: "consultation",
    title: "Book a Consultation Form",
    slug: "book-consultation",
    eyebrow: "Architecture Consultation",
    heading: "Book an Architecture Consultation",
    intro: "Discuss architecture decisions and delivery steps with an engineering lead.",
    submitLabel: "Request Consultation",
    successHeading: "Consultation Request Confirmed",
    successBody:
      "Thank you. Your consultation request is logged securely and we will confirm a slot via email.",
    privacyConsentText:
      "I agree that NAVOSYS may store these details to coordinate our technical consultation.",
    fieldsConfig: [
      { name: "fullName", label: "Full Name", type: "text", required: true },
      { name: "workEmail", label: "Work Email", type: "email", required: true },
      { name: "phone", label: "Mobile Number", type: "tel", required: true, placeholder: "Enter mobile number" },
      { name: "company", label: "Organization", type: "text", required: false },
      { name: "roleTitle", label: "Your Role", type: "text", required: false },
      { name: "serviceInterest", label: "Topic / Service Area", type: "service-select", required: false },
      { name: "preferredDate", label: "Preferred Timeframe", type: "text", required: false },
      { name: "message", label: "Discussion Agenda", type: "textarea", required: true },
    ],
    selectOptions: { timelines: ["This Week", "Next 2 Weeks", "Flexible"] },
  },
  assessment: {
    formKind: "assessment",
    title: "Request Technical Assessment Form",
    slug: "request-assessment",
    eyebrow: "Readiness & Risk Audit",
    heading: "Request a Structured Technical Assessment",
    intro: "Establish an objective baseline before major migrations or builds.",
    submitLabel: "Request Assessment",
    successHeading: "Assessment Request Logged",
    successBody:
      "Thank you. Your assessment request is saved securely and our team will follow up.",
    privacyConsentText:
      "I agree to share these details so NAVOSYS can scope the requested technical assessment.",
    fieldsConfig: [
      { name: "fullName", label: "Full Name", type: "text", required: true },
      { name: "workEmail", label: "Work Email", type: "email", required: true },
      { name: "phone", label: "Mobile Number", type: "tel", required: true, placeholder: "Enter mobile number" },
      { name: "company", label: "Organization", type: "text", required: true },
      { name: "assessmentFocus", label: "Assessment Track", type: "assessment-select", required: true },
      { name: "serviceInterest", label: "Related Service Area", type: "service-select", required: false },
      { name: "timeline", label: "Target Window", type: "timeline-select", required: false },
      { name: "message", label: "Environment Overview", type: "textarea", required: true },
    ],
    selectOptions: {
      assessments: [
        { slug: "cloud-readiness", label: "Cloud & Architecture Readiness Assessment" },
        { slug: "hybrid-cloud", label: "Hybrid Cloud & Networking Assessment" },
        { slug: "modernization", label: "IT & Application Modernization Assessment" },
        { slug: "ai-readiness", label: "AI & Process Automation Feasibility Review" },
        { slug: "security-readiness", label: "Platform Security Baseline Review" },
        { slug: "data-readiness", label: "Data Pipeline & BI Readiness Audit" },
      ],
      timelines: ["Immediate (Within 2 weeks)", "Next 30 Days", "Next Quarter"],
    },
  },
};

export async function getFormDefinition(
  formKind: LeadFormKind
): Promise<CmsFormDefinition> {
  const response = await fetchStrapi<StrapiCollectionResponse<CmsFormDefinition>>(
    `/api/form-definitions?filters[formKind][$eq]=${encodeURIComponent(formKind)}`,
    {
      tags: ["form-definitions", `form-definition:${formKind}`],
      revalidate: 60,
    }
  );

  const match = response?.data?.[0];
  if (!match || !Array.isArray(match.fieldsConfig)) {
    return DEFAULT_FORM_DEFINITIONS[formKind];
  }

  const hasPhone = match.fieldsConfig.some((field) => field.name === "phone");
  const fieldsConfig = hasPhone
    ? match.fieldsConfig
    : (() => {
        const next = [...match.fieldsConfig];
        const phoneField = {
          name: "phone",
          label: "Mobile Number",
          type: "tel" as const,
          required: true,
          placeholder: "Enter mobile number",
        };
        const emailIdx = next.findIndex((f) => f.name === "workEmail");
        if (emailIdx >= 0) {
          next.splice(emailIdx + 1, 0, phoneField);
        } else {
          next.push(phoneField);
        }
        return next;
      })();

  return {
    ...DEFAULT_FORM_DEFINITIONS[formKind],
    ...match,
    fieldsConfig,
  };
}

export function resolveFormKindFromPage(
  fullPath: string,
  sections?: Array<{ __component?: string; formKind?: string }>
): LeadFormKind {
  const formPlaceholder = sections?.find(
    (s) => s.__component === "sections.form-placeholder"
  );
  const kind = formPlaceholder?.formKind;
  if (
    kind === "contact" ||
    kind === "quote" ||
    kind === "consultation" ||
    kind === "assessment"
  ) {
    return kind;
  }

  if (fullPath.includes("get-quote")) return "quote";
  if (fullPath.includes("book-consultation")) return "consultation";
  if (fullPath.includes("request-assessment")) return "assessment";
  return "contact";
}
