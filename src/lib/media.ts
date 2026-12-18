/**
 * Where site media lives: the public bucket in Supabase storage. Pages ask for
 * it under /media, which next.config rewrites here.
 */
export const MEDIA_ORIGIN =
  "https://eisvdiypdhqebatccxpr.supabase.co/storage/v1/object/public/venue-platform-media-public-dev";

/** A site's custom font, which every site saves under the same name. */
export const customFontPath = (siteId: string) =>
  `sites/${siteId}/fonts/custom.woff2`;
