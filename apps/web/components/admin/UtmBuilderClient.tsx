"use client";

import { useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Heading,
  Section,
  Text,
} from "@/components/ui";
import { FormField, Input, Select } from "@/components/ui/FormField";
import type { DiscoverableRouteOption } from "@/lib/analytics/route-discovery";
import {
  buildTrackedUtmUrl,
  NAVOSYS_PRODUCTION_ORIGIN,
  STANDARD_UTM_MEDIUMS,
  STANDARD_UTM_SOURCES,
} from "@/lib/analytics/utm";

const SUGGESTED_CAMPAIGNS = [
  "ai_integration_launch",
  "ai_agents_promotion",
  "cloud_migration_campaign",
  "software_development_campaign",
  "web_development_campaign",
  "mobile_app_campaign",
  "data_analytics_campaign",
  "international_lead_generation",
  "uk_business_outreach",
  "us_business_outreach",
  "singapore_business_outreach",
] as const;

export interface UtmBuilderClientProps {
  routes: DiscoverableRouteOption[];
  siteOrigin?: string;
}

export function UtmBuilderClient({
  routes,
  siteOrigin = NAVOSYS_PRODUCTION_ORIGIN,
}: UtmBuilderClientProps) {
  const defaultRoute =
    routes.find((r) => r.path === "/services/ai-integration")?.path ||
    routes[0]?.path ||
    "/";

  const [destinationMode, setDestinationMode] = useState<"route" | "custom">(
    "route"
  );
  const [selectedRoute, setSelectedRoute] = useState(defaultRoute);
  const [customUrl, setCustomUrl] = useState("");
  const [sourceSelection, setSourceSelection] = useState("linkedin");
  const [customSource, setCustomSource] = useState("");
  const [mediumSelection, setMediumSelection] = useState("organic_social");
  const [customMedium, setCustomMedium] = useState("");
  const [campaign, setCampaign] = useState("ai_integration_launch");
  const [content, setContent] = useState("");
  const [term, setTerm] = useState("");
  const [copied, setCopied] = useState(false);

  const effectiveDestination =
    destinationMode === "route" ? selectedRoute : customUrl;
  const effectiveSource =
    sourceSelection === "__custom__" ? customSource : sourceSelection;
  const effectiveMedium =
    mediumSelection === "__custom__" ? customMedium : mediumSelection;

  const generated = useMemo(
    () =>
      buildTrackedUtmUrl({
        destination: effectiveDestination,
        utmSource: effectiveSource,
        utmMedium: effectiveMedium,
        utmCampaign: campaign,
        utmContent: content,
        utmTerm: term,
        baseOrigin: siteOrigin,
      }),
    [
      effectiveDestination,
      effectiveSource,
      effectiveMedium,
      campaign,
      content,
      term,
      siteOrigin,
    ]
  );

  async function handleCopy() {
    if (!generated.ok) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(generated.url);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function handleReset() {
    setDestinationMode("route");
    setSelectedRoute(defaultRoute);
    setCustomUrl("");
    setSourceSelection("linkedin");
    setCustomSource("");
    setMediumSelection("organic_social");
    setCustomMedium("");
    setCampaign("");
    setContent("");
    setTerm("");
    setCopied(false);
  }

  return (
    <Section surface="sand" spacing="default" aria-labelledby="utm-builder-heading">
      <Container size="wide">
        <div className="max-w-3xl">
          <Text variant="eyebrow" className="text-navy">
            Campaign Link Generator
          </Text>
          <Heading as="h1" id="utm-builder-heading" className="mt-2 text-ink">
            NAVOSYS UTM URL Builder
          </Heading>
          <Text variant="muted" className="mt-2">
            Build standardized, validated tracking URLs for LinkedIn, Google,
            Upwork, email outreach, WhatsApp, and regional campaigns without
            duplicating UTM query parameters.
          </Text>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Card surface="white" className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={destinationMode === "route" ? "primary" : "outline"}
                onClick={() => setDestinationMode("route")}
              >
                Select Existing Website Page
              </Button>
              <Button
                type="button"
                size="sm"
                variant={destinationMode === "custom" ? "primary" : "outline"}
                onClick={() => setDestinationMode("custom")}
              >
                Custom Destination URL
              </Button>
            </div>

            {destinationMode === "route" ? (
              <FormField
                id="utm-route-select"
                label="NAVOSYS Page Destination"
                required
                hint="Discovered dynamically from published CMS pages, services, industries, case studies, and insights."
              >
                <Select
                  id="utm-route-select"
                  value={selectedRoute}
                  onChange={(e) => {
                    setSelectedRoute(e.target.value);
                    setCopied(false);
                  }}
                >
                  {routes.map((route) => (
                    <option key={route.path} value={route.path}>
                      [{route.group}] {route.label}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : (
              <FormField
                id="utm-custom-destination"
                label="Custom Destination URL or Path"
                required
                hint="Example: https://navosys.in/contact/get-quote?service=ai-integration"
              >
                <Input
                  id="utm-custom-destination"
                  type="url"
                  value={customUrl}
                  onChange={(e) => {
                    setCustomUrl(e.target.value);
                    setCopied(false);
                  }}
                  placeholder="https://navosys.in/services/cloud-migration"
                />
              </FormField>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="utm-source-select"
                label="Source (utm_source)"
                required
              >
                <Select
                  id="utm-source-select"
                  value={sourceSelection}
                  onChange={(e) => {
                    setSourceSelection(e.target.value);
                    setCopied(false);
                  }}
                >
                  {STANDARD_UTM_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                  <option value="__custom__">Custom source / partner...</option>
                </Select>
              </FormField>

              <FormField
                id="utm-medium-select"
                label="Medium (utm_medium)"
                required
              >
                <Select
                  id="utm-medium-select"
                  value={mediumSelection}
                  onChange={(e) => {
                    setMediumSelection(e.target.value);
                    setCopied(false);
                  }}
                >
                  {STANDARD_UTM_MEDIUMS.map((med) => (
                    <option key={med} value={med}>
                      {med}
                    </option>
                  ))}
                  <option value="__custom__">Custom medium...</option>
                </Select>
              </FormField>
            </div>

            {(sourceSelection === "__custom__" ||
              mediumSelection === "__custom__") && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {sourceSelection === "__custom__" ? (
                  <FormField
                    id="utm-custom-source"
                    label="Custom utm_source"
                    required
                  >
                    <Input
                      id="utm-custom-source"
                      value={customSource}
                      onChange={(e) => {
                        setCustomSource(e.target.value);
                        setCopied(false);
                      }}
                      placeholder="partner_agency_uk"
                    />
                  </FormField>
                ) : (
                  <div />
                )}

                {mediumSelection === "__custom__" ? (
                  <FormField
                    id="utm-custom-medium"
                    label="Custom utm_medium"
                    required
                  >
                    <Input
                      id="utm-custom-medium"
                      value={customMedium}
                      onChange={(e) => {
                        setCustomMedium(e.target.value);
                        setCopied(false);
                      }}
                      placeholder="community_post"
                    />
                  </FormField>
                ) : null}
              </div>
            )}

            <FormField
              id="utm-campaign-input"
              label="Campaign Name (utm_campaign)"
              required
              hint="Normalized to lowercase_with_underscores. Pick a preset or enter a custom name."
            >
              <div className="space-y-2">
                <Input
                  id="utm-campaign-input"
                  value={campaign}
                  onChange={(e) => {
                    setCampaign(e.target.value);
                    setCopied(false);
                  }}
                  placeholder="ai_integration_launch"
                />
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_CAMPAIGNS.slice(0, 6).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setCampaign(preset);
                        setCopied(false);
                      }}
                      className="rounded-md border border-border bg-canvas px-2 py-1 text-[11px] font-medium text-navy transition-colors hover:border-teal"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="utm-content-input"
                label="Content (utm_content)"
                hint="Optional: founder_post_01, hero_cta, video_v2"
              >
                <Input
                  id="utm-content-input"
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    setCopied(false);
                  }}
                  placeholder="founder_post_01"
                />
              </FormField>

              <FormField
                id="utm-term-input"
                label="Term / Keyword (utm_term)"
                hint="Optional: ai_automation, cloud_migration"
              >
                <Input
                  id="utm-term-input"
                  value={term}
                  onChange={(e) => {
                    setTerm(e.target.value);
                    setCopied(false);
                  }}
                  placeholder="ai_automation"
                />
              </FormField>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="button"
                variant="primary"
                disabled={!generated.ok}
                onClick={handleCopy}
              >
                {copied ? "Copied Tracked URL" : "Copy URL"}
              </Button>
              <Button type="button" variant="outline" onClick={handleReset}>
                Reset Form
              </Button>
            </div>
          </Card>

          <div className="space-y-5 lg:col-span-5">
            <Card surface="white" className="border-t-2 border-t-navy">
              <div className="flex items-center justify-between gap-2">
                <Text variant="eyebrow" className="text-navy">
                  Generated URL Preview
                </Text>
                {generated.ok ? (
                  <Badge variant={generated.isExternal ? "gold" : "teal"}>
                    {generated.isExternal ? "External Domain" : "NAVOSYS Route"}
                  </Badge>
                ) : (
                  <Badge variant="neutral">Incomplete / Invalid</Badge>
                )}
              </div>

              {generated.ok ? (
                <div className="mt-4 space-y-4">
                  <div className="rounded-lg border border-border bg-canvas p-3 font-mono text-xs break-all text-ink">
                    {generated.url}
                  </div>

                  {generated.warnings.map((w) => (
                    <Alert key={w} variant="warning" title="External destination notice">
                      {w}
                    </Alert>
                  ))}

                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <dt className="font-semibold text-navy-muted">utm_source</dt>
                    <dd className="font-mono text-ink">
                      {generated.utms.utm_source}
                    </dd>
                    <dt className="font-semibold text-navy-muted">utm_medium</dt>
                    <dd className="font-mono text-ink">
                      {generated.utms.utm_medium}
                    </dd>
                    <dt className="font-semibold text-navy-muted">
                      utm_campaign
                    </dt>
                    <dd className="font-mono text-ink">
                      {generated.utms.utm_campaign}
                    </dd>
                    <dt className="font-semibold text-navy-muted">utm_content</dt>
                    <dd className="font-mono text-ink">
                      {generated.utms.utm_content || "—"}
                    </dd>
                    <dt className="font-semibold text-navy-muted">utm_term</dt>
                    <dd className="font-mono text-ink">
                      {generated.utms.utm_term || "—"}
                    </dd>
                  </dl>
                </div>
              ) : (
                <div className="mt-4">
                  <Alert variant="error" title="Validation error">
                    {generated.error}
                  </Alert>
                </div>
              )}
            </Card>
          </div>
        </div>
      </Container>
    </Section>
  );
}
