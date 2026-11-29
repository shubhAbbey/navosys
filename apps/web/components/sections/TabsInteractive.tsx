"use client";

import { useId, useRef, useState } from "react";
import {
  ArrowRightIcon,
  ButtonLink,
  Card,
  CheckIcon,
  Container,
  Heading,
  Section,
  Text,
} from "@/components/ui";
import { isSafeLinkUrl } from "@/lib/content/safe-rich-text";
import type { TabsSectionData } from "@/types/cms";
import { getSectionAnchorId, SectionHeader } from "./section-utils";

export function TabsSection({ section }: { section: TabsSectionData }) {
  const surface = section.surface ?? "sand";
  const cardSurface = surface === "navy" ? "navy" : "white";
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabs = [...(section.tabs ?? [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  const [activeIndex, setActiveIndex] = useState(0);

  if (tabs.length === 0) {
    return null;
  }

  const safeIndex = Math.min(activeIndex, tabs.length - 1);
  const currentTab = tabs[safeIndex];
  const highlights = (currentTab.highlights ?? "")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next = idx;
    if (event.key === "ArrowRight") {
      next = (idx + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      next = (idx - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setActiveIndex(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
    >
      <Container size="wide">
        <SectionHeader
          eyebrow={section.eyebrow}
          heading={section.heading}
          intro={section.intro}
          surface={surface}
        />

        <div className="mt-8">
          <div
            role="tablist"
            aria-label={section.heading}
            className="inline-flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface p-1.5 shadow-2xs"
          >
            {tabs.map((tab, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={`${tab.label}-${idx}`}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`${baseId}-tab-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`${baseId}-panel-${idx}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveIndex(idx)}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  className={`min-h-10 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-150 ${
                    isSelected
                      ? "bg-navy text-white shadow-2xs"
                      : "text-navy-muted hover:bg-canvas hover:text-navy"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <Card
          id={`${baseId}-panel-${safeIndex}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${safeIndex}`}
          surface={cardSurface}
          className="mt-6"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className={highlights.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
              <Heading as="h3" className="text-ink">
                {currentTab.title}
              </Heading>
              <Text className="mt-3 text-navy-muted">{currentTab.content}</Text>
              {currentTab.ctaLabel &&
              currentTab.ctaUrl &&
              isSafeLinkUrl(currentTab.ctaUrl) ? (
                <div className="mt-6">
                  <ButtonLink href={currentTab.ctaUrl} variant="primary" size="sm">
                    <span>{currentTab.ctaLabel}</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </ButtonLink>
                </div>
              ) : null}
            </div>

            {highlights.length > 0 ? (
              <div className="rounded-xl border border-border bg-canvas p-5 lg:col-span-5">
                <Text variant="eyebrow" className="text-navy">
                  Key Outcomes
                </Text>
                <ul className="mt-3 space-y-2.5 text-sm text-ink">
                  {highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Card>
      </Container>
    </Section>
  );
}
