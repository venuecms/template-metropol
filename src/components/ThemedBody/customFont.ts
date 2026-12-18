import { cacheLife } from "next/cache";

import { MEDIA_ORIGIN, customFontPath } from "@/lib/media";

/**
 * Where a page loads the site's custom font from: the route that serves it
 * for a year, versioned by the file's etag in storage so a re-uploaded font
 * gets a new URL. The etag is looked up at most hourly; until it is, or if
 * storage does not give one, the URL goes unversioned and is cached for an hour.
 */
export const customFontUrl = async (siteId: string) => {
  "use cache";
  cacheLife("hours");

  const head = await fetch(`${MEDIA_ORIGIN}/${customFontPath(siteId)}`, {
    method: "HEAD",
  }).catch(() => null);
  const etag = head?.ok ? head.headers.get("etag") : null;
  const version = etag?.replace(/^W\//, "").replaceAll('"', "");

  return `/fonts/${siteId}/custom.woff2${version ? `?v=${encodeURIComponent(version)}` : ""}`;
};
