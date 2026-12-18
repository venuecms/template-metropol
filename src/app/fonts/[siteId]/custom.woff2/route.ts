import { MEDIA_ORIGIN, customFontPath } from "@/lib/media";

const YEAR = "public, max-age=31536000, s-maxage=31536000, immutable";
const HOUR = "public, max-age=3600, s-maxage=3600";

/**
 * A site's custom font, served with a cache lifetime of our own. Under /media
 * it comes through the rewrite to storage, and Next keeps storage's one-hour
 * Cache-Control there whatever next.config or the proxy set.
 *
 * A year is only safe for a URL that changes with the file, and the file's
 * name never does: a re-uploaded font replaces custom.woff2. So the year is for
 * a request carrying the `v` that `customFontUrl` adds from the file's etag;
 * anything else keeps storage's hour.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const { siteId } = await params;

  if (!/^[a-z0-9]+$/i.test(siteId)) {
    return new Response(null, { status: 404 });
  }

  const upstream = await fetch(`${MEDIA_ORIGIN}/${customFontPath(siteId)}`);

  if (!upstream.ok || !upstream.body) {
    return new Response(null, { status: upstream.status === 404 ? 404 : 502 });
  }

  const versioned = new URL(request.url).searchParams.has("v");

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "font/woff2",
      "Cache-Control": versioned ? YEAR : HOUR,
    },
  });
}
