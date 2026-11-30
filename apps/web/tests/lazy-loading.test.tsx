import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LazySection } from "@/components/ui";
import { LazyVideoEmbed } from "@/components/sections/LazyVideoEmbed";
import { SectionRenderer } from "@/components/sections";
import type { CmsPageSection } from "@/types/cms";

interface ObserverStubRecord {
  callback: IntersectionObserverCallback;
  target: Element | null;
  disconnect: ReturnType<typeof vi.fn>;
}

function setupIntersectionObserverStub(): ObserverStubRecord {
  const record: ObserverStubRecord = {
    callback: () => undefined,
    target: null,
    disconnect: vi.fn(),
  };

  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = "160px 0px";
    readonly thresholds = [0.01];

    constructor(callback: IntersectionObserverCallback) {
      record.callback = callback;
    }

    observe(element: Element) {
      record.target = element;
    }

    unobserve() {}

    disconnect() {
      record.disconnect();
    }

    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  return record;
}

describe("Scroll-Based Lazy Loading", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reveals offscreen LazySection only after IntersectionObserver reports viewport entry while keeping SSR content", () => {
    const observer = setupIntersectionObserverStub();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      top: 1800,
      bottom: 2200,
      left: 0,
      right: 1200,
      width: 1200,
      height: 400,
      x: 0,
      y: 1800,
      toJSON: () => ({}),
    });

    const { container } = render(
      <LazySection data-section-component="sections.rich-text">
        <h2>SEO Preserved Heading</h2>
      </LazySection>
    );

    const wrapper = container.querySelector("[data-lazy-section='true']");
    expect(wrapper).not.toBeNull();
    expect(screen.getByText("SEO Preserved Heading")).toBeInTheDocument();
    expect(wrapper).toHaveAttribute("data-lazy-state", "pending");

    act(() => {
      observer.callback(
        [
          {
            isIntersecting: true,
            intersectionRatio: 0.5,
            target: wrapper as Element,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      );
    });

    expect(wrapper).toHaveAttribute("data-lazy-state", "visible");
    expect(observer.disconnect).toHaveBeenCalled();
  });

  it("renders SectionRenderer index 0 hero media eagerly and lazily wraps below-the-fold sections", () => {
    setupIntersectionObserverStub();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      top: 1600,
      bottom: 2000,
      left: 0,
      right: 1200,
      width: 1200,
      height: 400,
      x: 0,
      y: 1600,
      toJSON: () => ({}),
    });

    const sections: CmsPageSection[] = [
      {
        __component: "sections.hero",
        heading: "Hero Banner",
        media: {
          url: "/brand/hero-sample.png",
          alternativeText: "Hero visual",
          width: 1200,
          height: 800,
        },
        sortOrder: 1,
        isVisible: true,
      },
      {
        __component: "sections.image-text",
        heading: "Below Fold Architecture",
        body: "Architecture details",
        media: {
          url: "/brand/secondary-sample.png",
          alternativeText: "Architecture visual",
          width: 1200,
          height: 800,
        },
        sortOrder: 2,
        isVisible: true,
      },
    ];

    const { container } = render(<SectionRenderer sections={sections} />);
    const wrappers = container.querySelectorAll("[data-section-component]");

    expect(wrappers).toHaveLength(2);
    expect(wrappers[0]).not.toHaveAttribute("data-lazy-section");
    expect(wrappers[1]).toHaveAttribute("data-lazy-section", "true");

    const heroImg = screen.getByAltText("Hero visual");
    const secondaryImg = screen.getByAltText("Architecture visual");

    expect(heroImg).not.toHaveAttribute("loading", "lazy");
    expect(secondaryImg).toHaveAttribute("loading", "lazy");
  });

  it("defers external video iframe loading until scrolled near viewport", () => {
    const observer = setupIntersectionObserverStub();

    const { container } = render(
      <LazyVideoEmbed
        embedUrl="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
        heading="Platform Overview"
      />
    );

    const videoBox = container.querySelector("[data-lazy-video='true']");
    expect(videoBox).toHaveAttribute("data-video-loaded", "false");
    expect(container.querySelector("iframe")).toBeNull();
    expect(
      screen.getByText(/Video player loads automatically as you scroll into view/i)
    ).toBeInTheDocument();

    act(() => {
      observer.callback(
        [
          {
            isIntersecting: true,
            intersectionRatio: 0.25,
            target: videoBox as Element,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      );
    });

    expect(videoBox).toHaveAttribute("data-video-loaded", "true");
    const iframe = container.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe).toHaveAttribute("loading", "lazy");
  });
});
