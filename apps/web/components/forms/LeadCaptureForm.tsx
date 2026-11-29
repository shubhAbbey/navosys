"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  Card,
  Container,
  Heading,
  MailIcon,
  MapPinIcon,
  Section,
  ShieldIcon,
  Text,
} from "@/components/ui";
import {
  Checkbox,
  FormField,
  Input,
  Select,
  Textarea,
} from "@/components/ui/FormField";
import type {
  CmsFormDefinition,
  CmsFormFieldConfig,
  CmsIndustrySummary,
  CmsServiceSummary,
  GlobalSettings,
} from "@/types/cms";

export interface LeadCaptureFormProps {
  definition: CmsFormDefinition;
  services: CmsServiceSummary[];
  industries: CmsIndustrySummary[];
  global?: GlobalSettings;
  prefill: {
    service?: string;
    industry?: string;
    assessment?: string;
    caseStudy?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string;
    utmContent?: string;
  };
  sourcePath: string;
}

export function LeadCaptureForm({
  definition,
  services,
  industries,
  global,
  prefill,
  sourcePath,
}: LeadCaptureFormProps) {
  const [values, setValues] = useState<Record<string, string>>(() => ({
    fullName: "",
    workEmail: "",
    company: "",
    phone: "",
    roleTitle: "",
    serviceInterest: prefill.service || "",
    industryInterest: prefill.industry || "",
    assessmentFocus: prefill.assessment || "",
    budgetRange: "",
    timeline: "",
    preferredDate: "",
    message: prefill.caseStudy
      ? `Interested in reference architecture similar to: ${prefill.caseStudy}`
      : "",
    honeypot: "",
  }));

  const [consentAccepted, setConsentAccepted] = useState(false);
  const [startedAt] = useState(() => Date.now() - 2000);
  const [referrer, setReferrer] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    leadCode: string;
    heading: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (typeof document !== "undefined" && document.referrer) {
      setReferrer(document.referrer);
    }
  }, []);

  const updateField = (name: string, nextValue: string) => {
    setValues((prev) => ({ ...prev, [name]: nextValue }));
    if (errors[name]) {
      setErrors((prev) => {
        const clone = { ...prev };
        delete clone[name];
        return clone;
      });
    }
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const clientErrors: Record<string, string> = {};
    for (const field of definition.fieldsConfig) {
      if (field.required && !values[field.name]?.trim()) {
        clientErrors[field.name] = `${field.label} is required.`;
      }
    }
    if (!consentAccepted) {
      clientErrors.consentAccepted = "Please confirm consent before submitting.";
    }
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSubmitError("Please complete all required fields before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          formKind: definition.formKind,
          ...values,
          consentAccepted,
          consentTextSnapshot: definition.privacyConsentText,
          startedAt,
          sourcePath,
          referrer,
          utmSource: prefill.utmSource || "",
          utmMedium: prefill.utmMedium || "",
          utmCampaign: prefill.utmCampaign || "",
          utmTerm: prefill.utmTerm || "",
          utmContent: prefill.utmContent || "",
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        leadCode?: string;
        heading?: string;
        message?: string;
        errors?: Record<string, string>;
      };

      if (!response.ok || !payload.ok) {
        if (payload.errors) {
          setErrors(payload.errors);
        }
        setSubmitError(
          payload.message || "Unable to submit your inquiry right now."
        );
        return;
      }

      setConfirmation({
        leadCode: payload.leadCode || "RECORDED",
        heading: payload.heading || definition.successHeading,
        message: payload.message || definition.successBody,
      });
    } catch {
      setSubmitError(
        "Network error while submitting your request. Please retry or email us directly."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function renderControl(field: CmsFormFieldConfig) {
    const id = `lead-${definition.formKind}-${field.name}`;
    const value = values[field.name] ?? "";
    const hasError = Boolean(errors[field.name]);

    if (field.type === "textarea") {
      return (
        <Textarea
          id={id}
          name={field.name}
          required={field.required}
          placeholder={field.placeholder}
          value={value}
          hasError={hasError}
          onChange={(e) => updateField(field.name, e.target.value)}
        />
      );
    }

    if (field.type === "service-select") {
      return (
        <Select
          id={id}
          name={field.name}
          required={field.required}
          value={value}
          hasError={hasError}
          onChange={(e) => updateField(field.name, e.target.value)}
        >
          <option value="">Select a service (optional)</option>
          {services.map((svc) => (
            <option key={svc.slug} value={svc.slug}>
              {svc.title}
            </option>
          ))}
        </Select>
      );
    }

    if (field.type === "industry-select") {
      return (
        <Select
          id={id}
          name={field.name}
          required={field.required}
          value={value}
          hasError={hasError}
          onChange={(e) => updateField(field.name, e.target.value)}
        >
          <option value="">Select an industry (optional)</option>
          {industries.map((ind) => (
            <option key={ind.slug} value={ind.slug}>
              {ind.title}
            </option>
          ))}
        </Select>
      );
    }

    if (field.type === "assessment-select") {
      const options = definition.selectOptions?.assessments ?? [];
      return (
        <Select
          id={id}
          name={field.name}
          required={field.required}
          value={value}
          hasError={hasError}
          onChange={(e) => updateField(field.name, e.target.value)}
        >
          <option value="">Select assessment track</option>
          {options.map((opt) => (
            <option key={opt.slug} value={opt.slug}>
              {opt.label}
            </option>
          ))}
        </Select>
      );
    }

    if (field.type === "budget-select") {
      const options = definition.selectOptions?.budgets ?? [];
      return (
        <Select
          id={id}
          name={field.name}
          required={field.required}
          value={value}
          hasError={hasError}
          onChange={(e) => updateField(field.name, e.target.value)}
        >
          <option value="">Select budget range (optional)</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </Select>
      );
    }

    if (field.type === "timeline-select") {
      const options = definition.selectOptions?.timelines ?? [];
      return (
        <Select
          id={id}
          name={field.name}
          required={field.required}
          value={value}
          hasError={hasError}
          onChange={(e) => updateField(field.name, e.target.value)}
        >
          <option value="">Select target timeline (optional)</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </Select>
      );
    }

    return (
      <Input
        id={id}
        name={field.name}
        type={field.type}
        required={field.required}
        placeholder={field.placeholder}
        value={value}
        hasError={hasError}
        onChange={(e) => updateField(field.name, e.target.value)}
      />
    );
  }

  return (
    <Section surface="sand" spacing="default" aria-labelledby="lead-form-heading">
      <Container size="wide">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Card surface="white">
              {definition.eyebrow ? (
                <Text variant="eyebrow" className="text-navy">
                  {definition.eyebrow}
                </Text>
              ) : null}
              <Heading as="h2" id="lead-form-heading" className="mt-2 text-ink">
                {definition.heading}
              </Heading>
              {definition.intro ? (
                <Text variant="muted" className="mt-2.5">
                  {definition.intro}
                </Text>
              ) : null}

              {confirmation ? (
                <div className="mt-6 space-y-4">
                  <Alert variant="success" title={confirmation.heading}>
                    <p>{confirmation.message}</p>
                    <p className="mt-2 font-mono text-xs">
                      Reference ID: {confirmation.leadCode}
                    </p>
                  </Alert>
                  <div className="flex flex-wrap gap-4">
                    <Link
                      href="/services"
                      className="text-sm font-semibold text-navy underline underline-offset-4 transition-colors hover:text-hover-accent"
                    >
                      Explore Services
                    </Link>
                    <Link
                      href="/insights"
                      className="text-sm font-semibold text-navy underline underline-offset-4 transition-colors hover:text-hover-accent"
                    >
                      Read Insights
                    </Link>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-6 space-y-5"
                >
                  {submitError ? (
                    <Alert variant="error" title="Please check your submission">
                      {submitError}
                    </Alert>
                  ) : null}

                  {/* Anti-spam honeypot field kept invisible to assistive tech and normal users */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor={`lead-${definition.formKind}-hp`}>
                      Leave this field blank
                    </label>
                    <input
                      id={`lead-${definition.formKind}-hp`}
                      type="text"
                      name="honeypot"
                      tabIndex={-1}
                      autoComplete="off"
                      value={values.honeypot}
                      onChange={(e) => updateField("honeypot", e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {definition.fieldsConfig.map((field) => {
                      const isFullSpan =
                        field.type === "textarea" ||
                        field.name === "assessmentFocus";
                      return (
                        <div
                          key={field.name}
                          className={isFullSpan ? "sm:col-span-2" : ""}
                        >
                          <FormField
                            id={`lead-${definition.formKind}-${field.name}`}
                            label={field.label}
                            required={Boolean(field.required)}
                            error={errors[field.name]}
                          >
                            {renderControl(field)}
                          </FormField>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <Checkbox
                      id={`lead-${definition.formKind}-consent`}
                      checked={consentAccepted}
                      hasError={Boolean(errors.consentAccepted)}
                      onChange={(e) => {
                        setConsentAccepted(e.target.checked);
                        if (errors.consentAccepted) {
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.consentAccepted;
                            return next;
                          });
                        }
                      }}
                      label={definition.privacyConsentText}
                    />
                    {errors.consentAccepted ? (
                      <p role="alert" className="mt-1 text-sm font-medium text-error">
                        Error: {errors.consentAccepted}
                      </p>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={submitting}
                    >
                      {submitting ? "Submitting..." : definition.submitLabel}
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <Card surface="white">
              <Text variant="eyebrow" className="text-navy">
                Direct Channels
              </Text>
              <Heading as="h3" className="mt-2 text-ink">
                Reach NAVOSYS Directly
              </Heading>
              <div className="mt-4 space-y-3.5 text-sm text-navy-muted">
                {global?.contactEmail ? (
                  <p className="flex items-start gap-2.5">
                    <MailIcon className="mt-0.5 h-4 w-4 text-teal" />
                    <span>
                      <strong className="block text-ink">Email</strong>
                      <a
                        href={`mailto:${global.contactEmail}`}
                        className="text-navy underline underline-offset-4 transition-colors hover:text-hover-accent"
                      >
                        {global.contactEmail}
                      </a>
                    </span>
                  </p>
                ) : null}
                {global?.contactLocation ? (
                  <p className="flex items-start gap-2.5">
                    <MapPinIcon className="mt-0.5 h-4 w-4 text-teal" />
                    <span>
                      <strong className="block text-ink">Region</strong>
                      <span>{global.contactLocation}</span>
                    </span>
                  </p>
                ) : null}
              </div>
            </Card>

            <Card surface="white" className="border-t-2 border-t-teal">
              <div className="flex items-center gap-2.5">
                <ShieldIcon className="h-5 w-5 text-navy" />
                <Text variant="eyebrow" className="text-navy">
                  Privacy & Confidentiality
                </Text>
              </div>
              <Heading as="h3" className="mt-2.5 text-ink">
                Restricted Lead Handling
              </Heading>
              <Text className="mt-2 text-sm leading-relaxed text-navy-muted">
                Submissions are validated server-side, stored in restricted CMS records, and never
                exposed via public APIs or third-party marketing trackers.
              </Text>
            </Card>
          </aside>
        </div>
      </Container>
    </Section>
  );
}
