import type { HTMLAttributes, ReactNode } from "react";

export type BadgeVariant = "neutral" | "teal" | "gold" | "navy";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-sand text-navy border-border",
  // Restrained Mist Blue accent tags (Secondary Accent #7D9BB7 / Soft Accent #B8C8D6)
  teal: "bg-teal/20 text-navy-deep border-teal/35",
  gold: "bg-mist/45 text-navy border-mist",
  navy: "bg-navy text-white border-transparent",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: ReactNode;
}

/**
 * Contrast-verified tag/eyebrow badge primitive in the Mist Blue palette.
 */
export function Badge({
  variant = "neutral",
  className = "",
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium tracking-wide ${BADGE_CLASSES[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </span>
  );
}
