"use client";

import { useId, useState } from "react";
import { Container, MinusIcon, PlusIcon, Section } from "@/components/ui";
import type { FaqAccordionSectionData } from "@/types/cms";
import { getSectionAnchorId, SectionHeader } from "./section-utils";

export function FaqAccordionSection({
  section,
}: {
  section: FaqAccordionSectionData;
}) {
  const surface = section.surface ?? "ivory";
  const isDark = surface === "navy";
  const baseId = useId();
  const items = [...(section.items ?? [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  const [openIndices, setOpenIndices] = useState<number[]>([0]);

  if (items.length === 0) {
    return null;
  }

  function toggleItem(index: number) {
    setOpenIndices((prev) => {
      const isOpen = prev.includes(index);
      if (section.allowMultiple) {
        return isOpen ? prev.filter((i) => i !== index) : [...prev, index];
      }
      return isOpen ? [] : [index];
    });
  }

  return (
    <Section
      id={getSectionAnchorId(section)}
      surface={surface}
      spacing={section.spacing ?? "default"}
    >
      <Container size="narrow">
        <SectionHeader
          eyebrow={section.eyebrow}
          heading={section.heading}
          intro={section.intro}
          surface={surface}
        />

        <div
          className={`mt-8 divide-y rounded-xl border ${
            isDark
              ? "divide-[#38506B] border-[#38506B] bg-navy-deep/30"
              : "divide-border border-border bg-surface mist-card-elevation"
          }`}
        >
          {items.map((item, idx) => {
            const isOpen = openIndices.includes(idx);
            const triggerId = `${baseId}-faq-btn-${idx}`;
            const panelId = `${baseId}-faq-panel-${idx}`;

            return (
              <div key={`${item.question}-${idx}`}>
                <h3>
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(idx)}
                    className={`flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] sm:px-6 ${
                      isDark
                        ? "text-white hover:bg-white/5 focus-visible:outline-white"
                        : "text-ink hover:bg-canvas focus-visible:outline-navy"
                    }`}
                  >
                    <span>{item.question}</span>
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isDark
                          ? "border-[#38506B] bg-white/5 text-mist"
                          : isOpen
                            ? "border-navy bg-navy text-white"
                            : "border-border bg-canvas text-navy"
                      }`}
                    >
                      {isOpen ? (
                        <MinusIcon className="h-3.5 w-3.5" />
                      ) : (
                        <PlusIcon className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>
                </h3>
                {isOpen ? (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className={`px-5 pb-5 text-sm leading-relaxed sm:px-6 ${
                      isDark ? "text-sand/90" : "text-navy-muted"
                    }`}
                  >
                    {item.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
