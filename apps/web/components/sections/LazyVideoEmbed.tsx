"use client";

import { useEffect, useRef, useState } from "react";

export interface LazyVideoEmbedProps {
  embedUrl?: string | null;
  videoFileUrl?: string | null;
  posterUrl?: string | null;
  heading: string;
}

/**
 * Viewport-aware video embed that keeps the aspect-video container sized on SSR (preventing CLS)
 * and defers iframe/video network loading until the visitor scrolls within 280px of the player.
 */
export function LazyVideoEmbed({
  embedUrl,
  videoFileUrl,
  posterUrl,
  heading,
}: LazyVideoEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(
    typeof IntersectionObserver === "undefined"
  );

  useEffect(() => {
    if (shouldLoad) {
      return;
    }

    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            setShouldLoad(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        rootMargin: "280px 0px",
        threshold: 0.01,
      }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [shouldLoad]);

  return (
    <div
      ref={containerRef}
      data-lazy-video="true"
      data-video-loaded={shouldLoad ? "true" : "false"}
      className="mt-8 aspect-video overflow-hidden rounded-2xl border border-border bg-navy-deep shadow-[0_18px_42px_-18px_rgba(37,59,83,0.18)]"
    >
      {!shouldLoad ? (
        <div
          role="region"
          aria-label={`${heading} video preview`}
          className="flex h-full w-full flex-col items-center justify-center gap-3 bg-navy-deep px-6 text-center text-mist"
        >
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white">
            ▶
          </span>
          <p className="text-sm font-medium text-white/90">{heading}</p>
          <p className="text-xs text-mist/80">
            Video player loads automatically as you scroll into view
          </p>
        </div>
      ) : embedUrl ? (
        <iframe
          src={embedUrl}
          title={heading}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      ) : videoFileUrl ? (
        <video
          controls
          preload="metadata"
          poster={posterUrl ?? undefined}
          className="h-full w-full"
        >
          <source src={videoFileUrl} />
        </video>
      ) : null}
    </div>
  );
}
