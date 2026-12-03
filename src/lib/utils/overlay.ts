/**
 * The black overlays' opacities, from public/_venue/config.schema.json:
 * `featuredOverlayOpacity` on homepage featured events and
 * `listingOverlayOpacity` on event list images. Each is a percentage from 5
 * to 85 in steps of 10, saved as a string like "65%" (older configs saved a
 * plain number).
 *
 * A value outside those steps, saved by hand or before the schema changed,
 * snaps to the nearest one rather than being ignored. Unset, or not a number,
 * is the schema default.
 */
export const DEFAULT_OVERLAY_OPACITY = 65;
export const DEFAULT_LISTING_OVERLAY_OPACITY = 55;

const MIN = 5;
const MAX = 85;
const STEP = 10;

const overlayOpacity = (raw: unknown, fallback: number): number => {
  const text = typeof raw === "string" ? raw.trim().replace(/%$/, "") : "";
  const value =
    typeof raw === "number" ? raw : text !== "" ? Number(text) : NaN;

  if (!Number.isFinite(value)) {
    return fallback;
  }

  const clamped = Math.min(MAX, Math.max(MIN, value));
  return MIN + Math.round((clamped - MIN) / STEP) * STEP;
};

export const featuredOverlayOpacity = (
  config: Record<string, unknown>,
): number =>
  overlayOpacity(config.featuredOverlayOpacity, DEFAULT_OVERLAY_OPACITY);

export const listingOverlayOpacity = (
  config: Record<string, unknown>,
): number =>
  overlayOpacity(config.listingOverlayOpacity, DEFAULT_LISTING_OVERLAY_OPACITY);
