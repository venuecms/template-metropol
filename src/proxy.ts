import { getSiteKeyByDomain } from "@venuecms/sdk-next";
import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";

import { i18nConfig, routing } from "./lib/i18n";

const handleI18nRouting = createMiddleware(routing);

/**
 * The site a request is for: the site whose custom domain it came in on, or
 * else its venuecms.com subdomain; the sample site on localhost.
 */
const siteKeyOf = async (host: string): Promise<string> => {
  // check the subdomain which we'll use as a the sitekey
  const subdomain = host.split(".")[0];

  // check if a custom domain exists (don't bother checking if it's hosted on venuecms.com)
  const domainSiteKey = /.*venuecms\.com.*/i.test(host)
    ? undefined
    : await getSiteKeyByDomain({ domain: host });

  const siteKey = domainSiteKey?.data
    ? domainSiteKey.data.siteKey
    : subdomain === "localhost" || subdomain === "venuecms"
      ? // Use the sample site by default so we can render without a siteKey (but also allow this to work even if you haven't edited this file and simply want to pass in an env var)
        "sample"
      : subdomain;

  return siteKey;
};

/**
 * Sites with their own favicon, by site key, in public/favicons. The root
 * layout links every page to /favicon.svg, and a request for it from one of
 * these sites is served that site's icon; every other site gets
 * public/favicon.svg.
 */
const SITE_FAVICONS = new Set(["metropol-bratislava"]);

export default async function proxy(request: NextRequest) {
  const url = new URL(request.url);
  const host = request.headers.get("host");

  if (!host) {
    return NextResponse.rewrite(new URL("/not-found", request.url));
  }

  // Nothing is served under /.well-known, so say so with a plain 404. Left to
  // the app, a path like /.well-known/ai-catalog.json reaches the
  // [siteKey]/[locale] route as site ".well-known", whose not-found comes
  // too late to change the status: agents and auditors asking for a manifest
  // got a 200 HTML page. A file put in public/.well-known later must be let
  // through here first.
  if (url.pathname.startsWith("/.well-known/")) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  if (url.pathname === "/favicon.svg") {
    const siteKey = await siteKeyOf(host);

    return SITE_FAVICONS.has(siteKey)
      ? NextResponse.rewrite(new URL(`/favicons/${siteKey}.svg`, request.url))
      : NextResponse.next();
  }

  request.headers.set("Authorization", `Bearer ${process.env.API_KEY}`);

  // ensure that all API requests carry this site's API key. You don't need this unless you are using client-side API calls.
  if (url.pathname.startsWith("/api/")) {
    let destination = `https://app.venuecms.com${url.pathname}`;

    const query = url.searchParams.toString();
    if (query) {
      destination += `?${query}`;
    }

    const headers = new Headers(request.headers);
    headers.set("Authorization", `Bearer ${process.env.VENUE_API_KEY}`);

    return NextResponse.rewrite(destination, {
      request: {
        headers,
      },
    });
  }

  const pathname = request.nextUrl.pathname;
  const pathnameIsMissingLocale = i18nConfig.locales.every(
    (locale) =>
      !pathname.startsWith(`/${locale}/`) && pathname !== `/${locale}`,
  );

  // I18n ROUTING

  // only reroute if locale is missing. Otherwise we want to use the domain routing
  if (pathnameIsMissingLocale) {
    const response = handleI18nRouting(request);

    return response;
  }

  const siteKey = await siteKeyOf(host);

  // rewrite with the sitekey as part of the path for caching and to give access to all sub pages
  const localizedURL = new URL(request.url);
  localizedURL.pathname = `${siteKey}${localizedURL.pathname}`;

  return NextResponse.rewrite(localizedURL);
}

export const config = {
  // Match only internationalized pathnames
  matcher: [
    "/favicon.svg",
    // Skipped by the last pattern for its dots; see the 404 above.
    "/.well-known/:path*",
    "/(.*rss\\.xml)",
    "/((?!node/|auth/|_next/|_static/|_vercel|_axiom/|media/|[\\w-]+\\.\\w+|.*\\..*).*)",
  ],
};
