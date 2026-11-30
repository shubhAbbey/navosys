"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export interface LazySectionProps {
  children: ReactNode;
  className?: string;
  /** IntersectionObserver rootMargin to start preparing sections before entering the viewport. */
  rootMargin?: string;
  /** Optional component identifier preserved for section registry inspection. */
  "data-section-component"?: string;
}

type LazyVisibilityState = "idle" | "pending" | "visible";

/**
 * Progressive below-the-fold wrapper that preserves full SSR HTML for SEO while deferring
 * offscreen browser layout/paint (`content-visibility: auto`) and revealing sections smoothly
 * as the visitor scrolls down the page.
 */
export function LazySection({
  children,
  className = "",
  rootMargin = "160px 0px",
  "data-section-component": dataSectionComponent,
}: LazySectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<LazyVisibilityState>("idle");

  useEffect(() => {
    const node = containerRef.current;
    if (!node) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (
      prefersReducedMotion ||
      typeof IntersectionObserver === "undefined"
    ) {
      setState("visible");
      return;
    }

    const rect = node.getBoundingClientRect();
    const viewportHeight =
      window.innerHeight || document.documentElement.clientHeight || 0;

    if (rect.top <= viewportHeight + 80) {
      setState("visible");
      return;
    }

    setState("pending");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setState("visible");
            observer.disconnect();
            break;
          }
        }
      },
      {
        rootMargin,
        threshold: 0.01,
      }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [rootMargin]);

  return (
    <div
      ref={containerRef}
      data-lazy-section="true"
      data-lazy-state={state}
      data-section-component={dataSectionComponent}
      className={`mist-lazy-section ${className}`.trim()}
    >
      {children}
    </div>
  );
}
