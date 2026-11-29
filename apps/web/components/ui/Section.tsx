import type { HTMLAttributes, ReactNode } from "react";

export type SectionSurface = "ivory" | "sand" | "navy";
export type SectionSpacing = "compact" | "default" | "spacious";

const SURFACE_CLASSES: Record<SectionSurface, string> = {
  // Primary Mist Blue Background (#F5F8FB)
  ivory: "bg-canvas text-navy",
  // Secondary Mist Blue Background (#E2EBF3)
  sand: "bg-sand text-navy",
  // Contrast Dark Navy Footer / Callout Surface (#253B53)
  navy: "bg-navy text-white [&_*]:focus-visible:outline-white",
};

const SPACING_CLASSES: Record<SectionSpacing, string> = {
  compact: "py-12 sm:py-16 lg:py-20",
  default: "py-16 sm:py-20 lg:py-24",
  spacious: "py-16 sm:py-24 lg:py-28",
};

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  surface?: SectionSurface;
  spacing?: SectionSpacing;
}

/**
 * Semantic section wrapper applying controlled Mist Blue background rhythm and whitespace.
 */
export function Section({
  children,
  surface = "ivory",
  spacing = "default",
  className = "",
  ...rest
}: SectionProps) {
  return (
    <section
      className={`${SURFACE_CLASSES[surface]} ${SPACING_CLASSES[spacing]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </section>
  );
}
