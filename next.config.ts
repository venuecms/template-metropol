import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { MEDIA_ORIGIN } from "./src/lib/media";

const withNextIntl = createNextIntlPlugin("./src/lib/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig: NextConfig = {
  transpilePackages: ["lucide-react", "@venuecms/sdk"],
  images: {
    minimumCacheTTL: 31536000,
    // Next's defaults with widths between them, so a browser picking from the
    // srcset rounds up to a file near the size the image is drawn. A `sizes`
    // in vw gets no width below the first of these, and the default 640 sent
    // ~400px grid cards a file half as wide again; 1280 and 1536 do the same
    // for full-width images that otherwise jumped from 1200 to 1920.
    deviceSizes: [420, 640, 750, 828, 1080, 1200, 1280, 1536, 1920, 2048, 3840],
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
        destination: `${MEDIA_ORIGIN}/:path*`,
      },
    ];
  },
  cacheComponents: true,
  // How long the Venue SDK's CMS reads are cached. Each read is a "use cache"
  // function, keyed and tagged by site, collection and record so the CMS can
  // clear it on publish, and it names Next's built-in "minutes" profile for a
  // successful read ("seconds" for a failed one, so it is retried soon). This
  // redefines "minutes" for the whole app; the values are Next's own preset,
  // written out so they can be changed here. In seconds:
  cacheLife: {
    minutes: {
      // how long a browser's router may reuse it without asking the server
      stale: 300,
      // how long before the server refreshes it in the background
      revalidate: 60,
      // how long before an unrefreshed entry is dropped
      expire: 3600,
    },
  },
  partialPrefetching: true,
  // Send metadata (title, description, Open Graph) in <head> for every
  // visitor. By default Next streams it into <body> for anything it doesn't
  // recognize as a crawler, and Lighthouse 13 no longer says it is one in its
  // user agent: it read no meta description. Googlebot was sent the streamed
  // version too. Before 16.4 this broke the prerendered shell's resume; in
  // 16.5.3 the dev server still reports an invariant for it ("did not produce
  // a static shell"), so it is set for production builds only.
  htmlLimitedBots: process.env.NODE_ENV === "production" ? /.*/ : undefined,
  experimental: {
    // Optimistic client cache for faster navigation
    staleTimes: {
      dynamic: 60,
      static: 180, // Cache static content for 3 minutes
    },
  },
};

export default withNextIntl(nextConfig);
