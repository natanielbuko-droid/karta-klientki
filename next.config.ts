import type { NextConfig } from "next";

/** Nagłówki bezpieczeństwa dla całej aplikacji. */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  // Czcionki do PDF muszą trafić do funkcji serwerowych na Vercel.
  outputFileTracingIncludes: {
    "/f/[token]": ["./assets/fonts/**"],
    "/klientki/[id]/podpis": ["./assets/fonts/**"],
    "/**": ["./assets/fonts/**"],
  },
  experimental: {
    serverActions: {
      // Podpis (PNG base64) w akcji serwerowej
      bodySizeLimit: "3mb",
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Service worker zawsze świeży
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default nextConfig;
