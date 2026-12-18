import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/lib/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig: NextConfig = {
  transpilePackages: ["lucide-react", "@venuecms/sdk"],
  images: {
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "eisvdiypdhqebatccxpr.supabase.co",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/media/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/media/:path*",
        destination:
          "https://eisvdiypdhqebatccxpr.supabase.co/storage/v1/object/public/venue-platform-media-public-dev/:path*",
      },
    ];
  },
  cacheComponents: true,
  // Asked for by 16.5; false keeps Cache Components as this app adopted it,
  // before Partial Prefetching existed.
  partialPrefetching: false,
  // Send metadata (title, description, Open Graph) in <head> for every
  // visitor. By default Next streams it into <body> for anything it doesn't
  // recognize as a crawler, and Lighthouse 13 no longer says it is one in its
  // user agent: it read no meta description. Googlebot was sent the streamed
  // version too. Before 16.4 this broke the prerendered shell's resume.
  htmlLimitedBots: /.*/,
  experimental: {
    // Optimistic client cache for faster navigation
    staleTimes: {
      dynamic: 60,
      static: 180, // Cache static content for 3 minutes
    },
  },
};

export default withNextIntl(nextConfig);
