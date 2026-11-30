import type { NextConfig } from "next";
import {
  buildApiCacheHeaders,
  buildSecurityHeaders,
} from "./lib/security/headers";

function buildStrapiImagePatterns(): NonNullable<
  NextConfig["images"]
>["remotePatterns"] {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
    {
      protocol: "http",
      hostname: "localhost",
      port: "1337",
      pathname: "/uploads/**",
    },
    {
      protocol: "http",
      hostname: "127.0.0.1",
      port: "1337",
      pathname: "/uploads/**",
    },
  ];

  const strapiUrl = process.env.STRAPI_URL;
  if (strapiUrl) {
    try {
      const parsed = new URL(strapiUrl);
      const protocol = parsed.protocol === "https:" ? "https" : "http";
      patterns.push({
        protocol,
        hostname: parsed.hostname,
        ...(parsed.port ? { port: parsed.port } : {}),
        pathname: "/uploads/**",
      });
    } catch {
      // Ignore malformed STRAPI_URL during static config evaluation
    }
  }

  return patterns;
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  ...(process.env.NEXT_OUTPUT_STANDALONE === "true"
    ? { output: "standalone" }
    : {}),
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [64, 128, 256, 384, 512, 640],
    minimumCacheTTL: 31536000,
    dangerouslyAllowSVG: true,
    contentDispositionType: "inline",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: buildStrapiImagePatterns(),
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: buildSecurityHeaders(),
      },
      {
        source: "/api/(.*)",
        headers: buildApiCacheHeaders(),
      },
    ];
  },
};

export default nextConfig;
