export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export interface BuildSecurityHeadersOptions {
  isProduction?: boolean;
  strapiUrl?: string | null;
}

function resolveOrigin(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) {
    return null;
  }
  try {
    return new URL(rawUrl).origin;
  } catch {
    return null;
  }
}

/**
 * Generates HTTP security headers aligned with OWASP / M0 requirements while permitting
 * Strapi media assets, Google Fonts, and approved YouTube/Vimeo video embeds.
 */
export function buildSecurityHeaders(
  options: BuildSecurityHeadersOptions = {}
): SecurityHeaderEntry[] {
  const isProduction =
    options.isProduction ?? process.env.NODE_ENV === "production";
  const strapiOrigin = resolveOrigin(
    options.strapiUrl ?? process.env.STRAPI_URL
  );

  const mediaOrigins = Array.from(
    new Set(
      [
        "'self'",
        "https:",
        "http://localhost:1337",
        "http://127.0.0.1:1337",
        strapiOrigin,
      ].filter((item): item is string => Boolean(item))
    )
  ).join(" ");

  const imgSrc = Array.from(
    new Set([
      "'self'",
      "data:",
      "blob:",
      "https://www.google-analytics.com",
      mediaOrigins,
    ])
  ).join(" ");

  const scriptSrc = isProduction
    ? "'self' 'unsafe-inline' https://www.googletagmanager.com"
    : "'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com";

  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "object-src 'none'",
    `img-src ${imgSrc}`,
    `media-src ${mediaOrigins}`,
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `script-src ${scriptSrc}`,
    "connect-src 'self' https:",
    ...(isProduction ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const headers: SecurityHeaderEntry[] = [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    },
    { key: "X-DNS-Prefetch-Control", value: "on" },
  ];

  if (isProduction) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  }

  return headers;
}

export function buildApiCacheHeaders(): SecurityHeaderEntry[] {
  return [
    { key: "Cache-Control", value: "no-store, max-age=0" },
    { key: "X-Content-Type-Options", value: "nosniff" },
  ];
}
