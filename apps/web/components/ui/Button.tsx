import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium tracking-[-0.01em] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-not-allowed disabled:opacity-55";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // Primary Mist Blue CTA: #253B53 bg, #FFFFFF text, #304D69 hover
  primary:
    "bg-navy text-white hover:bg-hover-accent active:bg-hover-accent border border-transparent shadow-2xs",
  // Secondary light CTA: #FFFFFF surface, #DFE7EE border, #253B53 text
  secondary:
    "bg-surface text-navy border border-border hover:border-teal hover:bg-canvas active:bg-canvas shadow-2xs",
  outline:
    "bg-transparent text-navy border border-border-strong/50 hover:border-navy hover:bg-sand/70 active:bg-sand",
  ghost:
    "bg-transparent text-navy border border-transparent hover:bg-sand/70 active:bg-sand",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 py-1.5 text-sm",
  md: "min-h-11 px-5 py-2.5 text-sm",
  lg: "min-h-12 px-6 py-3 text-base",
};

function getButtonClasses(
  variant: ButtonVariant,
  size: ButtonSize,
  className: string
): string {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim();
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

/**
 * Accessible action button primitive adhering to the Mist Blue theme system.
 */
export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClasses(variant, size, className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface ButtonLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

/**
 * Next.js Link styled with Mist Blue button variants for navigation CTAs.
 */
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={getButtonClasses(variant, size, className)}
      {...rest}
    >
      {children}
    </Link>
  );
}
