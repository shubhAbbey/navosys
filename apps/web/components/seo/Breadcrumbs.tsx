import Link from "next/link";
import type { BreadcrumbItem } from "@/types/cms";

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

/**
 * Understated Mist Blue breadcrumb navigation trail.
 */
export function Breadcrumbs({ items }: BreadcrumbsProps) {
  if (items.length <= 1) {
    return null;
  }

  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-border bg-surface/80 px-3 py-1.5 text-xs text-navy-muted sm:text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={`${item.href}-${index}`} className="flex items-center gap-2">
              {index > 0 ? (
                <span aria-hidden="true" className="text-mist">
                  /
                </span>
              ) : null}
              {isLast ? (
                <span aria-current="page" className="font-medium text-navy">
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="transition-colors hover:text-navy hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
