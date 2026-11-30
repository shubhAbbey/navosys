import { existsSync } from "fs";
import path from "path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ServiceDetailView, ServicesCatalog } from "@/components/services";
import {
  resolveServiceGalleryItems,
  resolveServiceHeroVisual,
} from "@/lib/media/service-visuals";
import { shouldUseUnoptimizedImage } from "@/lib/strapi/client";
import nextConfig from "@/next.config";
import type { CmsService, ServicePillar } from "@/types/cms";

const BASE_SERVICE: CmsService = {
  documentId: "svc-visual-test",
  title: "Cloud Migration",
  slug: "cloud-migration",
  fullPath: "/services/cloud-migration",
  pillar: "cloud-and-it",
  summary: "Structured migration and landing zone architecture.",
  description: "Reliable multi-wave cloud transitions.",
  featuredImage: null,
  order: 11,
  isFeatured: true,
  isIndexable: true,
  capabilities: [
    {
      title: "Landing Zones",
      description: "Isolated network and IAM tiers.",
      order: 1,
    },
  ],
  benefits: [],
  deliverables: [],
  processSteps: [],
  technologies: [],
  useCases: [],
  faqs: [],
  relatedServices: [],
  primaryCta: null,
  secondaryCta: null,
  seo: null,
  sections: [],
};

describe("High-Resolution Service Visuals & Image Optimization", () => {
  it("configures Next.js AVIF/WebP formats and 4K deviceSizes while optimizing local raster images", () => {
    expect(nextConfig.images?.formats).toEqual(["image/avif", "image/webp"]);
    expect(nextConfig.images?.deviceSizes).toContain(3840);

    expect(
      shouldUseUnoptimizedImage("/images/services/navosys-cloud-readiness-audit.jpg")
    ).toBe(false);
    expect(
      shouldUseUnoptimizedImage("/images/services/navosys-cloud-architecture.png")
    ).toBe(false);
    expect(shouldUseUnoptimizedImage("/brand/navosys-mark.svg")).toBe(true);
    expect(
      shouldUseUnoptimizedImage("http://127.0.0.1:1337/uploads/sample.png")
    ).toBe(true);
  });

  it("ships all resolved service hero and gallery assets in public/images/services and cms/seed-assets/services", () => {
    const pillars: ServicePillar[] = [
      "cloud-and-it",
      "ai-and-automation",
      "software-engineering",
      "data-and-analytics",
    ];
    const webRoot = process.cwd();

    for (const pillar of pillars) {
      const hero = resolveServiceHeroVisual({
        ...BASE_SERVICE,
        slug: pillar,
        pillar,
      });
      const gallery = resolveServiceGalleryItems({
        ...BASE_SERVICE,
        slug: pillar,
        pillar,
      });

      expect(gallery).toHaveLength(3);

      for (const media of [hero.media, ...gallery.map((g) => g.image)]) {
        expect(media?.url).toMatch(/^\/images\/services\//);
        const fileName = media!.url.split("/").pop()!;
        expect(
          existsSync(path.join(webRoot, "public", "images", "services", fileName))
        ).toBe(true);
        expect(
          existsSync(
            path.resolve(webRoot, "..", "..", "cms", "seed-assets", "services", fileName)
          )
        ).toBe(true);
      }
    }
  });

  it("renders eager hero visual and lazy-loaded 3-card architecture showcase on service detail & catalog views", () => {
    render(<ServicesCatalog services={[BASE_SERVICE]} />);
    const catalogImages = screen.getAllByRole("img");
    expect(catalogImages.length).toBeGreaterThanOrEqual(1);
    expect(catalogImages[0]).toHaveAttribute("loading", "lazy");

    render(<ServiceDetailView service={BASE_SERVICE} />);
    expect(
      screen.getByRole("heading", {
        name: "Cloud Migration Architecture & Blueprints",
      })
    ).toBeInTheDocument();

    const detailImages = screen.getAllByRole("img");
    // 1 hero (priority/eager) + 3 lazy gallery images + catalog images from previous render
    const lazyImages = detailImages.filter(
      (img) => img.getAttribute("loading") === "lazy"
    );
    expect(lazyImages.length).toBeGreaterThanOrEqual(3);
  });
});
