import {
  IMAGE_FALLBACK_CLASS,
  IMAGE_FRAME_CLASS,
  MISSING_IMAGE_ATTR,
} from "@/components/VenueImage";

/**
 * Sites with their own stand-in for a missing image, by site key: a picture
 * in public/ set in the middle of a box of `color`, which should match the
 * picture's own background so the two read as one tile at any aspect ratio.
 * Every other site keeps the SDK's default placeholder.
 */
export const SITE_IMAGE_FALLBACKS: Record<
  string,
  { src: string; color: string }
> = {
  "metropol-bratislava": {
    src: "/favicons/metropol-bratislava.svg",
    color: "rgb(11, 97, 217)",
  },
};

/**
 * The stylesheet that turns VenueImage's fallback layer on for a site, or
 * null for a site without a fallback.
 *
 * The layer sits behind the image, so it shows in two cases:
 *
 * - The record has no image. The SDK still draws its default placeholder
 *   there, which is hidden so the fallback shows in its place.
 * - The image is still loading. next/image draws its blur placeholder as the
 *   image's inline `background-image` until the image has loaded, so that is
 *   cleared to let the fallback show through, and the fallback pulses for as
 *   long as it is there. Once the image has loaded the layer is hidden, so a
 *   transparent image doesn't show it behind.
 *
 * A loading image's fallback waits `LOADING_DELAY_MS` before it shows, so an
 * image that loads quickly, as a cached one does, comes in straight over the
 * page rather than blinking the fallback first. The wait starts when the image
 * itself arrives: the SDK streams it in after the frame, and the layer is
 * hidden until then, so its animations start over.
 */
const LOADING_DELAY_MS = 400;

export const buildImageFallbackCss = (siteKey?: string) => {
  const fallback = siteKey ? SITE_IMAGE_FALLBACKS[siteKey] : undefined;
  if (!fallback) return null;

  const frame = `.${IMAGE_FRAME_CLASS}`;
  const missing = `${frame}[${MISSING_IMAGE_ATTR}]`;
  const layer = `.${IMAGE_FALLBACK_CLASS}`;
  const loading = `img[style*="background-image"]`;

  return `
  ${layer} {
    background: url("${fallback.src}") center / contain no-repeat ${fallback.color};
  }
  ${missing} img { visibility: hidden; }
  ${frame} ${loading} { background-image: none !important; }
  ${frame}:not([${MISSING_IMAGE_ATTR}]):not(:has(${loading})) ${layer} { display: none; }
  @keyframes venue-fallback-appear { from { opacity: 0; } }
  @keyframes venue-fallback-pulse { 50% { opacity: 0.5; } }
  ${frame}:not([${MISSING_IMAGE_ATTR}]) ${layer} {
    animation: venue-fallback-appear 1ms ${LOADING_DELAY_MS}ms backwards;
  }
  @media (prefers-reduced-motion: no-preference) {
    ${frame}:not([${MISSING_IMAGE_ATTR}]) ${layer} {
      animation:
        venue-fallback-appear 300ms ease-out ${LOADING_DELAY_MS}ms backwards,
        venue-fallback-pulse 1.5s ease-in-out ${LOADING_DELAY_MS + 300}ms infinite;
    }
  }
`;
};
