"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Alert,
  Badge,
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
import {
  COUNTRY_CODE_OPTIONS,
  normalizePhoneNumber,
} from "@/lib/validation/phone";
import { getStoredAttribution } from "@/lib/analytics/attribution";
import { trackGaEvent } from "@/lib/analytics/ga4";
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
  /** Delay before an incomplete OTP request is automatically recorded as an unverified lead (defaults to 60s). */
  unverifiedTimeoutMs?: number;
}

export function LeadCaptureForm({
  definition,
  services,
  industries,
  global,
  prefill,
  sourcePath,
  unverifiedTimeoutMs = 60000,
}: LeadCaptureFormProps) {
  const hasPhoneOtpFlow = definition.fieldsConfig.some(
    (field) => field.name === "phone" || field.type === "tel"
  );

  const [values, setValues] = useState<Record<string, string>>(() => ({
    fullName: "",
    workEmail: "",
    company: "",
    countryCode: "+91",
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
    verificationStatus: "verified" | "unverified";
  } | null>(null);

  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpInfo, setOtpInfo] = useState<string | null>(null);

  const unverifiedLeadRef = useRef<{
    documentId: string | null;
    leadCode: string;
  } | null>(null);
  const submittingRef = useRef(false);
  const formStartedRef = useRef(false);
  const conversionFiredForLeadRef = useRef<string | null>(null);
  const confirmationRef = useRef(confirmation);
  confirmationRef.current = confirmation;

  const markFormStarted = () => {
    if (formStartedRef.current) {
      return;
    }
    formStartedRef.current = true;
    const attr = getStoredAttribution();
    const active = attr?.latest_touch ?? attr?.first_touch;
    trackGaEvent("contact_form_start", {
      form_type: definition.formKind,
      form_id: definition.slug,
      service_name: values.serviceInterest || undefined,
      source: prefill.utmSource || active?.utm_source || undefined,
      medium: prefill.utmMedium || active?.utm_medium || undefined,
      campaign: prefill.utmCampaign || active?.utm_campaign || undefined,
    });
  };

  const latestPayloadRef = useRef({
    values,
    consentAccepted,
    otpToken,
    otpCode,
    referrer,
  });
  latestPayloadRef.current = {
    values,
    consentAccepted,
    otpToken,
    otpCode,
    referrer,
  };

  useEffect(() => {
    if (typeof document !== "undefined" && document.referrer) {
      setReferrer(document.referrer);
    }
  }, []);

  useEffect(() => {
    if (!otpToken || confirmation) {
      return;
    }

    const buildPartialBody = () => {
      const snap = latestPayloadRef.current;
      const storedAttr = getStoredAttribution();
      const activeTouch =
        storedAttr?.latest_touch ?? storedAttr?.first_touch ?? null;
      return JSON.stringify({
        formKind: definition.formKind,
        ...snap.values,
        consentAccepted: snap.consentAccepted,
        consentTextSnapshot: definition.privacyConsentText,
        otpToken: snap.otpToken,
        sourcePath,
        referrer: snap.referrer,
        utmSource: prefill.utmSource || activeTouch?.utm_source || "",
        utmMedium: prefill.utmMedium || activeTouch?.utm_medium || "",
        utmCampaign: prefill.utmCampaign || activeTouch?.utm_campaign || "",
        utmTerm: prefill.utmTerm || activeTouch?.utm_term || "",
        utmContent: prefill.utmContent || activeTouch?.utm_content || "",
        attribution: storedAttr,
      });
    };

    const timer = window.setTimeout(async () => {
      const snap = latestPayloadRef.current;
      if (
        confirmationRef.current ||
        submittingRef.current ||
        unverifiedLeadRef.current ||
        snap.otpCode.trim().length > 0 ||
        !snap.otpToken
      ) {
        return;
      }

      try {
        const res = await fetch("/api/leads/unverified", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: buildPartialBody(),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            leadCode?: string;
            documentId?: string | null;
          };
          if (data.ok && data.leadCode) {
            unverifiedLeadRef.current = {
              documentId: data.documentId ?? null,
              leadCode: data.leadCode,
            };
          }
        }
      } catch {
        // Silent background capture fallback
      }
    }, unverifiedTimeoutMs);

    const handlePageHide = () => {
      const snap = latestPayloadRef.current;
      if (
        confirmationRef.current ||
        submittingRef.current ||
        unverifiedLeadRef.current ||
        snap.otpCode.trim().length > 0 ||
        !snap.otpToken ||
        typeof navigator === "undefined" ||
        typeof navigator.sendBeacon !== "function"
      ) {
        return;
      }
      const blob = new Blob([buildPartialBody()], {
        type: "application/json",
      });
      navigator.sendBeacon("/api/leads/unverified", blob);
    };

    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [
    confirmation,
    definition.formKind,
    definition.privacyConsentText,
    otpToken,
    prefill.utmCampaign,
    prefill.utmContent,
    prefill.utmMedium,
    prefill.utmSource,
    prefill.utmTerm,
    sourcePath,
    unverifiedTimeoutMs,
  ]);

  const updateField = (name: string, nextValue: string) => {
    markFormStarted();
    setValues((prev) => ({ ...prev, [name]: nextValue }));
    if (name === "phone" || name === "countryCode" || name === "workEmail") {
      if (otpToken) {
        setOtpToken(null);
        setOtpCode("");
        setOtpInfo(null);
      }
      unverifiedLeadRef.current = null;
    }
    if (errors[name]) {
      setErrors((prev) => {
        const clone = { ...prev };
        delete clone[name];
        return clone;
      });
    }
  };

  function validateClientFields(): Record<string, string> {
    const clientErrors: Record<string, string> = {};
    for (const field of definition.fieldsConfig) {
      if (field.required && !values[field.name]?.trim()) {
        clientErrors[field.name] = `${field.label} is required.`;
      }
    }
    if (hasPhoneOtpFlow || values.phone?.trim()) {
      const phoneCheck = normalizePhoneNumber(values.countryCode, values.phone);
      if (!phoneCheck.ok) {
        clientErrors.phone = phoneCheck.error;
      }
    }
    if (!consentAccepted) {
      clientErrors.consentAccepted = "Please confirm consent before submitting.";
    }
    return clientErrors;
  }

  async function requestOtpStep() {
    const clientErrors = validateClientFields();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSubmitError("Please complete all required fields before requesting an OTP.");
      return;
    }

    const phoneCheck = normalizePhoneNumber(values.countryCode, values.phone);
    if (!phoneCheck.ok) {
      setErrors((prev) => ({ ...prev, phone: phoneCheck.error }));
      return;
    }

    setOtpSending(true);
    try {
      const response = await fetch("/api/leads/otp/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          formKind: definition.formKind,
          countryCode: values.countryCode,
          phone: values.phone,
          workEmail: values.workEmail,
          fullName: values.fullName,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        otpToken?: string;
        maskedTarget?: string;
        deliveryChannel?: "email" | "sms";
        message?: string;
        errors?: Record<string, string>;
      };

      if (!response.ok || !payload.ok || !payload.otpToken) {
        if (payload.errors) {
          setErrors((prev) => ({ ...prev, ...payload.errors }));
        }
        setSubmitError(
          payload.message || "Unable to send verification OTP right now."
        );
        return;
      }

      unverifiedLeadRef.current = null;
      setOtpToken(payload.otpToken);
      setOtpCode("");
      setOtpInfo(
        payload.deliveryChannel === "sms"
          ? `Verification OTP sent to ${payload.maskedTarget || phoneCheck.e164}.`
          : `Verification OTP sent to ${payload.maskedTarget || "your work email"} to verify ${phoneCheck.e164}.`
      );
    } catch {
      setSubmitError("Network error while sending OTP. Please retry.");
    } finally {
      setOtpSending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    if (hasPhoneOtpFlow && !otpToken) {
      await requestOtpStep();
      return;
    }

    const clientErrors = validateClientFields();
    if (hasPhoneOtpFlow && otpCode.trim().length < 6) {
      clientErrors.otpCode = "Please enter the 6-digit OTP to submit.";
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSubmitError("Please complete all required fields before submitting.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const storedAttr = getStoredAttribution();
      const activeTouch =
        storedAttr?.latest_touch ?? storedAttr?.first_touch ?? null;
      const resolvedUtmSource =
        prefill.utmSource || activeTouch?.utm_source || "";
      const resolvedUtmMedium =
        prefill.utmMedium || activeTouch?.utm_medium || "";
      const resolvedUtmCampaign =
        prefill.utmCampaign || activeTouch?.utm_campaign || "";
      const resolvedUtmTerm = prefill.utmTerm || activeTouch?.utm_term || "";
      const resolvedUtmContent =
        prefill.utmContent || activeTouch?.utm_content || "";

      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          formKind: definition.formKind,
          ...values,
          otpToken,
          otpCode: otpCode.trim(),
          unverifiedLeadDocumentId:
            unverifiedLeadRef.current?.documentId ?? undefined,
          unverifiedLeadCode: unverifiedLeadRef.current?.leadCode ?? undefined,
          consentAccepted,
          consentTextSnapshot: definition.privacyConsentText,
          startedAt,
          sourcePath,
          referrer,
          utmSource: resolvedUtmSource,
          utmMedium: resolvedUtmMedium,
          utmCampaign: resolvedUtmCampaign,
          utmTerm: resolvedUtmTerm,
          utmContent: resolvedUtmContent,
          attribution: storedAttr,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        leadCode?: string;
        verificationStatus?: "verified" | "unverified";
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

      const finalLeadCode = payload.leadCode || "RECORDED";
      if (conversionFiredForLeadRef.current !== finalLeadCode) {
        conversionFiredForLeadRef.current = finalLeadCode;
        const conversionParams = {
          form_type: definition.formKind,
          form_id: definition.slug,
          service_name: values.serviceInterest || undefined,
          source: resolvedUtmSource || undefined,
          medium: resolvedUtmMedium || undefined,
          campaign: resolvedUtmCampaign || undefined,
          content: resolvedUtmContent || undefined,
          term: resolvedUtmTerm || undefined,
        };
        trackGaEvent("lead_form_submit", conversionParams);
        if (definition.formKind === "quote") {
          trackGaEvent("quotation_request", conversionParams);
        } else if (definition.formKind === "consultation") {
          trackGaEvent("consultation_request", conversionParams);
        }
      }

      setConfirmation({
        leadCode: finalLeadCode,
        heading: payload.heading || definition.successHeading,
        message: payload.message || definition.successBody,
        verificationStatus: payload.verificationStatus ?? "unverified",
      });
    } catch {
      setSubmitError(
        "Network error while submitting your request. Please retry or email us directly."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function renderControl(field: CmsFormFieldConfig) {
    const id = `lead-${definition.formKind}-${field.name}`;
    const value = values[field.name] ?? "";
    const hasError = Boolean(errors[field.name]);

    if (field.name === "phone" || field.type === "tel") {
      return (
        <div className="space-y-2.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Select
              id={`lead-${definition.formKind}-countryCode`}
              name="countryCode"
              aria-label="Country code"
              value={values.countryCode}
              onChange={(e) => updateField("countryCode", e.target.value)}
              className="shrink-0 sm:w-44"
            >
              {COUNTRY_CODE_OPTIONS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </Select>

            <Input
              id={id}
              name={field.name}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              required={field.required}
              placeholder={field.placeholder || "Enter mobile number"}
              value={value}
              hasError={hasError}
              onChange={(e) => updateField(field.name, e.target.value)}
              className="flex-1"
            />
          </div>

          {otpInfo ? (
            <p className="text-xs font-medium text-teal-deep" role="status">
              {otpInfo}
            </p>
          ) : (
            <p className="text-xs text-navy-muted">
              Select your country code and enter your mobile number. Clicking{" "}
              <strong className="font-semibold text-navy">
                {definition.submitLabel}
              </strong>{" "}
              below will send a 6-digit verification code.
            </p>
          )}
        </div>
      );
    }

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

  const isOtpReadyToVerifySubmit = !hasPhoneOtpFlow || !otpToken || otpCode.trim().length === 6;
  const primaryButtonDisabled =
    otpSending || submitting || (hasPhoneOtpFlow && Boolean(otpToken) && !isOtpReadyToVerifySubmit);
  const primaryButtonLabel = submitting
    ? "Submitting..."
    : definition.submitLabel;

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
                    <div className="mb-2">
                      <Badge
                        variant={
                          confirmation.verificationStatus === "verified"
                            ? "teal"
                            : "neutral"
                        }
                      >
                        {confirmation.verificationStatus === "verified"
                          ? "Verified Lead"
                          : "Unverified Lead"}
                      </Badge>
                    </div>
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
                        field.name === "phone" ||
                        field.type === "tel" ||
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

                  {hasPhoneOtpFlow && otpToken ? (
                    <div className="rounded-lg border border-border bg-canvas/80 p-4">
                      <FormField
                        id={`lead-${definition.formKind}-otpCode`}
                        label="Verification OTP"
                        required
                        hint="Enter the 6-digit OTP sent to your email to enable submission as a Verified Lead. Editing email or mobile resets OTP."
                        error={errors.otpCode}
                      >
                        <Input
                          id={`lead-${definition.formKind}-otpCode`}
                          name="otpCode"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          autoComplete="one-time-code"
                          placeholder="Enter 6-digit OTP"
                          value={otpCode}
                          hasError={Boolean(errors.otpCode)}
                          onChange={(e) => {
                            const digits = e.target.value
                              .replace(/[^\d]/g, "")
                              .slice(0, 6);
                            setOtpCode(digits);
                            if (errors.otpCode) {
                              setErrors((prev) => {
                                const clone = { ...prev };
                                delete clone.otpCode;
                                return clone;
                              });
                            }
                          }}
                        />
                      </FormField>
                    </div>
                  ) : null}

                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={primaryButtonDisabled}
                      aria-busy={otpSending || submitting}
                    >
                      {primaryButtonLabel}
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
