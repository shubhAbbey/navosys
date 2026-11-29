import type { HTMLAttributes, ReactNode } from "react";

export type CardSurface = "ivory" | "sand" | "white" | "navy";

const CARD_SURFACE_CLASSES: Record<CardSurface, string> = {
  // Primary Mist Blue cards default to crisp White (#FFFFFF) with subtle #DFE7EE border
  white: "bg-surface text-ink border-border mist-card-elevation",
  ivory: "bg-surface text-ink border-border mist-card-elevation",
  sand: "bg-canvas text-ink border-border shadow-2xs",
  navy: "bg-navy text-white border-[#38506B]",
};

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  surface?: CardSurface;
  interactive?: boolean;
  children: ReactNode;
}

/**
 * Clean architectural card surface with subtle hairline border and restrained hover response.
 */
export function Card({
  surface = "white",
  interactive = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  const interactiveClasses = interactive
    ? "transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-teal"
    : "";

  return (
    <div
      className={`rounded-xl border p-6 sm:p-7 ${CARD_SURFACE_CLASSES[surface]} ${interactiveClasses} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
