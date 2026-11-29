import type { HTMLAttributes, ReactNode } from "react";

export type AlertVariant = "info" | "success" | "warning" | "error";

const ALERT_STYLES: Record<
  AlertVariant,
  { container: string; label: string }
> = {
  info: {
    container: "bg-surface text-ink border-border border-l-navy",
    label: "Notice",
  },
  success: {
    container: "bg-success-surface text-success border-success/40 border-l-success",
    label: "Success",
  },
  warning: {
    container: "bg-warning-surface text-warning border-warning/40 border-l-warning",
    label: "Warning",
  },
  error: {
    container: "bg-error-surface text-error border-error/40 border-l-error",
    label: "Error",
  },
};

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
}

/**
 * Accessible status banner pairing explicit text labels with Mist Blue borders and surfaces.
 */
export function Alert({
  variant = "info",
  title,
  children,
  className = "",
  ...rest
}: AlertProps) {
  const style = ALERT_STYLES[variant];
  const role = variant === "error" || variant === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={`rounded-lg border border-l-4 px-4 py-3.5 text-sm shadow-2xs ${style.container} ${className}`.trim()}
      {...rest}
    >
      <p className="font-semibold">{title ?? style.label}</p>
      <div className="mt-1 leading-relaxed">{children}</div>
    </div>
  );
}
