import type { HTMLAttributes, ReactNode } from "react";

export type HeadingLevel = "h1" | "h2" | "h3" | "h4";
export type HeadingScale = "display" | "h1" | "h2" | "h3" | "h4";

const HEADING_CLASSES: Record<HeadingScale, string> = {
  display:
    "font-[family-name:var(--navosys-font-display)] text-3xl font-bold tracking-[-0.025em] sm:text-4xl lg:text-[2.75rem] leading-[1.12]",
  h1: "font-[family-name:var(--navosys-font-display)] text-2xl font-bold tracking-[-0.02em] sm:text-3xl lg:text-4xl leading-[1.18]",
  h2: "font-[family-name:var(--navosys-font-display)] text-xl font-semibold tracking-[-0.015em] sm:text-2xl lg:text-[1.875rem] leading-[1.24]",
  h3: "font-[family-name:var(--navosys-font-display)] text-lg font-semibold tracking-[-0.01em] sm:text-xl leading-[1.32]",
  h4: "font-[family-name:var(--navosys-font-display)] text-base font-semibold tracking-[-0.005em] leading-[1.4]",
};

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingLevel;
  scale?: HeadingScale;
  children: ReactNode;
}

/**
 * Refined editorial heading decoupled from visual scale for clean semantic hierarchy.
 */
export function Heading({
  as = "h2",
  scale,
  children,
  className = "",
  ...rest
}: HeadingProps) {
  const Tag = as;
  const resolvedScale = scale ?? as;

  return (
    <Tag
      className={`${HEADING_CLASSES[resolvedScale]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export type TextVariant = "lead" | "body" | "muted" | "eyebrow";

const TEXT_CLASSES: Record<TextVariant, string> = {
  lead: "text-base leading-relaxed sm:text-lg",
  body: "text-base leading-relaxed",
  muted: "text-sm leading-relaxed text-navy-muted",
  eyebrow: "text-xs font-semibold tracking-[0.14em] uppercase",
};

export interface TextProps extends HTMLAttributes<HTMLParagraphElement> {
  variant?: TextVariant;
  children: ReactNode;
}

/**
 * Readable body typography primitive with Mist Blue hierarchy.
 */
export function Text({
  variant = "body",
  children,
  className = "",
  ...rest
}: TextProps) {
  return (
    <p className={`${TEXT_CLASSES[variant]} ${className}`.trim()} {...rest}>
      {children}
    </p>
  );
}
