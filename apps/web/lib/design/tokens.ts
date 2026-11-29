/**
 * Central NAVOSYS Design System Tokens — Mist Blue Theme.
 * Mirrors CSS custom properties in styles/globals.css for programmatic validation and reuse.
 */

export const NAVOSYS_COLORS = {
  // Primary Mist Blue Palette
  primaryBackground: "#F5F8FB",
  secondaryBackground: "#E2EBF3",
  primaryBrand: "#253B53",
  secondaryAccent: "#7D9BB7",
  softAccent: "#B8C8D6",
  primaryText: "#263444",
  secondaryText: "#657483",
  secondaryTextOnMist: "#4A5C70",
  border: "#DFE7EE",
  borderStrong: "#657483",
  whiteSurface: "#FFFFFF",
  hoverAccent: "#304D69",
  navyDeep: "#18283A",
  darkBorder: "#38506B",

  // Semantic Status Tokens (WCAG 2.2 AA Contrast Verified)
  error: "#8F2D2D",
  errorSurface: "#FDF4F3",
  success: "#245C52",
  successSurface: "#F2F8F6",
  warning: "#7A4E1D",
  warningSurface: "#FBF7F0",
} as const;

export const NAVOSYS_TYPOGRAPHY = {
  displayFont:
    '"Manrope", "Inter", "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  bodyFont:
    '"Inter", "Manrope", "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  monoFont:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  scale: {
    display: { size: "2.75rem", lineHeight: "1.12", weight: "700", tracking: "-0.025em" },
    h1: { size: "2.25rem", lineHeight: "1.18", weight: "700", tracking: "-0.02em" },
    h2: { size: "1.875rem", lineHeight: "1.24", weight: "600", tracking: "-0.015em" },
    h3: { size: "1.25rem", lineHeight: "1.32", weight: "600", tracking: "-0.01em" },
    h4: { size: "1rem", lineHeight: "1.4", weight: "600", tracking: "-0.005em" },
    lead: { size: "1.125rem", lineHeight: "1.65", weight: "400" },
    body: { size: "1rem", lineHeight: "1.65", weight: "400" },
    small: { size: "0.875rem", lineHeight: "1.55", weight: "400" },
    eyebrow: { size: "0.75rem", lineHeight: "1.3", weight: "600", tracking: "0.14em" },
  },
} as const;

export const NAVOSYS_SPACING = {
  sectionCompact: "py-12 sm:py-16 lg:py-20",
  sectionDefault: "py-16 sm:py-20 lg:py-24",
  sectionSpacious: "py-16 sm:py-24 lg:py-28",
  containerGutter: "px-4 sm:px-6 lg:px-8",
  cardPadding: "p-6 sm:p-7",
  gridGap: "gap-6 lg:gap-7",
} as const;

export const NAVOSYS_BORDERS = {
  hairline: `1px solid ${NAVOSYS_COLORS.border}`,
  control: `1px solid ${NAVOSYS_COLORS.borderStrong}`,
  dark: `1px solid ${NAVOSYS_COLORS.darkBorder}`,
} as const;

export const NAVOSYS_RADIUS = {
  sm: "0.375rem",
  md: "0.5rem",
  lg: "0.75rem",
  xl: "1rem",
  pill: "9999px",
} as const;

export const NAVOSYS_SHADOWS = {
  none: "none",
  xs: "0 1px 2px rgba(37, 59, 83, 0.04)",
  card: "0 1px 2px rgba(37, 59, 83, 0.04), 0 8px 24px -14px rgba(37, 59, 83, 0.1)",
  cardHover:
    "0 2px 6px rgba(37, 59, 83, 0.06), 0 14px 30px -14px rgba(37, 59, 83, 0.14)",
  elevated: "0 18px 42px -18px rgba(37, 59, 83, 0.16)",
} as const;

export const NAVOSYS_TRANSITIONS = {
  fast: "160ms cubic-bezier(0.22, 1, 0.36, 1)",
  medium: "240ms cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

export const NAVOSYS_BUTTON_TOKENS = {
  primary: {
    background: NAVOSYS_COLORS.primaryBrand,
    text: NAVOSYS_COLORS.whiteSurface,
    hoverBackground: NAVOSYS_COLORS.hoverAccent,
    border: "transparent",
  },
  secondary: {
    background: NAVOSYS_COLORS.whiteSurface,
    text: NAVOSYS_COLORS.primaryBrand,
    hoverBackground: NAVOSYS_COLORS.primaryBackground,
    border: NAVOSYS_COLORS.border,
  },
  outline: {
    background: "transparent",
    text: NAVOSYS_COLORS.primaryBrand,
    hoverBackground: NAVOSYS_COLORS.secondaryBackground,
    border: NAVOSYS_COLORS.border,
  },
} as const;

export const NAVOSYS_CARD_TOKENS = {
  surface: NAVOSYS_COLORS.whiteSurface,
  subtleSurface: NAVOSYS_COLORS.primaryBackground,
  border: NAVOSYS_COLORS.border,
  hoverBorder: NAVOSYS_COLORS.softAccent,
  radius: NAVOSYS_RADIUS.lg,
  shadow: NAVOSYS_SHADOWS.card,
} as const;

export const NAVOSYS_BREAKPOINTS = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const;

export interface ContrastPair {
  name: string;
  foreground: string;
  background: string;
  minimumRatio: number;
}

/**
 * Approved Mist Blue foreground/background pairs verified against WCAG 2.2 AA thresholds
 * (4.5:1 for normal text, 3.0:1 for non-text UI controls/borders).
 */
export const APPROVED_CONTRAST_PAIRS: readonly ContrastPair[] = [
  {
    name: "Primary Text on Primary Background (#F5F8FB)",
    foreground: NAVOSYS_COLORS.primaryText,
    background: NAVOSYS_COLORS.primaryBackground,
    minimumRatio: 4.5,
  },
  {
    name: "Primary Text on Secondary Background (#E2EBF3)",
    foreground: NAVOSYS_COLORS.primaryText,
    background: NAVOSYS_COLORS.secondaryBackground,
    minimumRatio: 4.5,
  },
  {
    name: "Primary Text on White Card Surface (#FFFFFF)",
    foreground: NAVOSYS_COLORS.primaryText,
    background: NAVOSYS_COLORS.whiteSurface,
    minimumRatio: 4.5,
  },
  {
    name: "Secondary Text (#657483) on White Card Surface (#FFFFFF)",
    foreground: NAVOSYS_COLORS.secondaryText,
    background: NAVOSYS_COLORS.whiteSurface,
    minimumRatio: 4.5,
  },
  {
    name: "Accessible Muted Text (#4A5C70) on Primary Background (#F5F8FB)",
    foreground: NAVOSYS_COLORS.secondaryTextOnMist,
    background: NAVOSYS_COLORS.primaryBackground,
    minimumRatio: 4.5,
  },
  {
    name: "Muted Text on Mist Surface (#E2EBF3)",
    foreground: NAVOSYS_COLORS.secondaryTextOnMist,
    background: NAVOSYS_COLORS.secondaryBackground,
    minimumRatio: 4.5,
  },
  {
    name: "White text on Primary Brand (#253B53)",
    foreground: NAVOSYS_COLORS.whiteSurface,
    background: NAVOSYS_COLORS.primaryBrand,
    minimumRatio: 4.5,
  },
  {
    name: "White text on Hover Accent (#304D69)",
    foreground: NAVOSYS_COLORS.whiteSurface,
    background: NAVOSYS_COLORS.hoverAccent,
    minimumRatio: 4.5,
  },
  {
    name: "Soft Accent (#B8C8D6) text on Primary Brand contrast footer",
    foreground: NAVOSYS_COLORS.softAccent,
    background: NAVOSYS_COLORS.primaryBrand,
    minimumRatio: 4.5,
  },
  {
    name: "Primary Brand text on Soft Accent badge (#B8C8D6)",
    foreground: NAVOSYS_COLORS.primaryBrand,
    background: NAVOSYS_COLORS.softAccent,
    minimumRatio: 4.5,
  },
  {
    name: "Deep Navy text on Secondary Accent badge (#7D9BB7)",
    foreground: NAVOSYS_COLORS.navyDeep,
    background: NAVOSYS_COLORS.secondaryAccent,
    minimumRatio: 4.5,
  },
  {
    name: "Form control border on White Surface",
    foreground: NAVOSYS_COLORS.borderStrong,
    background: NAVOSYS_COLORS.whiteSurface,
    minimumRatio: 3.0,
  },
  {
    name: "Form control border on Primary Background (#F5F8FB)",
    foreground: NAVOSYS_COLORS.borderStrong,
    background: NAVOSYS_COLORS.primaryBackground,
    minimumRatio: 3.0,
  },
  {
    name: "Error text on Error surface",
    foreground: NAVOSYS_COLORS.error,
    background: NAVOSYS_COLORS.errorSurface,
    minimumRatio: 4.5,
  },
  {
    name: "Success text on Success surface",
    foreground: NAVOSYS_COLORS.success,
    background: NAVOSYS_COLORS.successSurface,
    minimumRatio: 4.5,
  },
  {
    name: "Warning text on Warning surface",
    foreground: NAVOSYS_COLORS.warning,
    background: NAVOSYS_COLORS.warningSurface,
    minimumRatio: 4.5,
  },
];
