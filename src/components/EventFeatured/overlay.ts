/**
 * The featured event overlay's opacity, from `featuredOverlayOpacity` in
 * public/_venue/config.schema.json: a percentage from 5 to 85 in steps of 10.
 *
 * A value outside those steps, saved by hand or before the schema changed,
 * snaps to the nearest one rather than being ignored. Unset, or not a number,
 * is the schema default.
 */
export const DEFAULT_OVERLAY_OPACITY = 65;

const MIN = 5;
const MAX = 85;
const STEP = 10;

export const featuredOverlayOpacity = (
  config: Record<string, unknown>,
): number => {
  const raw = config.featuredOverlayOpacity;
  const value =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && raw.trim() !== ""
        ? Number(raw)
        : NaN;

  if (!Number.isFinite(value)) {
    return DEFAULT_OVERLAY_OPACITY;
  }

  const clamped = Math.min(MAX, Math.max(MIN, value));
  return MIN + Math.round((clamped - MIN) / STEP) * STEP;
};
