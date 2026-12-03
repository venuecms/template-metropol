import { MediaItem, VenueImage as SdkVenueImage } from "@venuecms/sdk-next";

import { cn } from "@/lib/utils";

/**
 * The SDK image knows `square` and `video` by name and takes anything else as
 * the class itself, so other ratios are mapped to their class here — spelled
 * out in full so Tailwind finds it.
 */
const ASPECTS = {
  square: "aspect-square",
  video: "aspect-video",
  classic: "aspect-[4/3]",
  // No ratio: the image fills whatever height its container gives it,
  // cropped to cover around its focal point.
  fill: "h-full",
};

export type VenueImageAspect = keyof typeof ASPECTS;

/** Marks an image the site-wide duotone filter applies to; see ThemedBody. */
export const FILTERABLE_IMAGE_CLASS = "venue-image";

/**
 * Marks a filtered image that keeps its duotone on hover rather than fading to
 * full color, for an image with text set over it; see ThemedBody.
 */
export const HELD_FILTER_CLASS = "venue-image-held";

/**
 * Wraps an image with an aspect, so a site's stand-in can sit behind it: the
 * fallback layer, `IMAGE_FALLBACK_CLASS`, shows while the image loads and in
 * place of a missing one. The layer is empty and invisible unless the site
 * has a fallback; see ThemedBody/imageFallback.
 */
export const IMAGE_FRAME_CLASS = "venue-fallback-frame";
export const IMAGE_FALLBACK_CLASS = "venue-fallback";
/** Set on the frame when the record has no image to show. */
export const MISSING_IMAGE_ATTR = "data-missing-image";

export const VenueImage = ({
  className,
  image,
  aspect,
  props,
  filter = false,
  withCredit = true,
  withCaption = false,
  holdFilter = false,
  overlayOpacity,
}: {
  className?: string;
  image?: Partial<MediaItem>;
  aspect?: VenueImageAspect;
  props?: object;
  /**
   * Whether the site's image filter, when switched on, reaches this image.
   * Listings opt in — the cards in an event, product or artist list — and
   * the homepage's featured events, so a record's own page, the hero and the
   * logo all show their images in full color.
   */
  filter?: boolean;
  /**
   * Whether the image's photo credit is set over its corner. On by default;
   * a dense grid of cards turns it off, where a credit on every image crowds
   * the cards. The image's own page still credits it.
   */
  withCredit?: boolean;
  /**
   * Whether the image's caption is set below it, left-aligned and styled like
   * the credit. Off by default; a record's own page turns it on.
   */
  withCaption?: boolean;
  /**
   * Whether a filtered image keeps its duotone on hover. Off by default, so a
   * listing card fades to color under the pointer; an image with text over it
   * holds the tint the text was set against.
   */
  holdFilter?: boolean;
  /**
   * A black layer over a filtered image, as a percentage from 0 to 100; none
   * unless given. Like the duotone, it fades away under the pointer unless
   * the image holds its filter.
   */
  overlayOpacity?: number;
}) => {
  const sdkImg = (
    <SdkVenueImage
      className={className}
      image={image}
      aspect={aspect && ASPECTS[aspect]}
      props={props}
    />
  );

  // Without an aspect the SDK draws nothing for a missing image and no
  // placeholder while one loads, so there is nothing for a fallback to stand
  // in for.
  const img = aspect ? (
    <div
      className={cn(
        IMAGE_FRAME_CLASS,
        "relative",
        aspect === "fill" && "h-full",
      )}
      {...{ [MISSING_IMAGE_ATTR]: image?.url ? undefined : "" }}
    >
      {/* Before the image, so the image paints over it once loaded. */}
      <div
        aria-hidden
        className={cn(
          IMAGE_FALLBACK_CLASS,
          "pointer-events-none absolute inset-0",
        )}
      />
      {sdkImg}
    </div>
  ) : (
    sdkImg
  );

  const caption = withCaption ? image?.caption?.trim() : undefined;

  const credited = (
    <CreditWrapper credit={withCredit ? image?.credit : null}>
      {filter ? (
        // The filter's tint is a layer over the image, so it needs a box of
        // its own to sit in; `isolate` keeps its blend to this image alone.
        <div
          className={cn(
            FILTERABLE_IMAGE_CLASS,
            "relative isolate",
            // Passes a filled image's height down through the tint's box.
            aspect === "fill" && "h-full",
            holdFilter && HELD_FILTER_CLASS,
            "group/venue-image",
          )}
        >
          {img}
          {overlayOpacity ? (
            <div
              aria-hidden
              className={cn(
                // Above the duotone layer, which is the box's `::after`.
                "pointer-events-none absolute inset-0 z-10 bg-black opacity-[var(--overlay-opacity)]",
                "motion-safe:transition-opacity motion-safe:duration-[400ms]",
                !holdFilter &&
                  "[@media(hover:hover)]:group-hover/venue-image:opacity-0",
              )}
              style={
                {
                  "--overlay-opacity": overlayOpacity / 100,
                } as React.CSSProperties
              }
            />
          ) : null}
        </div>
      ) : (
        img
      )}
    </CreditWrapper>
  );

  return caption ? (
    <figure className="flex flex-col gap-1">
      {credited}
      <figcaption className={cn(IMAGE_NOTE_CLASS, "text-start")}>
        {caption}
      </figcaption>
    </figure>
  ) : (
    credited
  );
};

/** The type the credit and caption share. */
const IMAGE_NOTE_CLASS = "text-xs text-muted opacity-60";

const CreditWrapper = ({
  children,
  credit,
}: {
  children?: React.ReactNode;
  credit?: string | null;
}) =>
  credit ? (
    <div className="relative">
      {children}
      <div
        className={cn(IMAGE_NOTE_CLASS, "absolute bottom--1 right-0 text-end")}
      >
        {credit}
      </div>
    </div>
  ) : (
    children
  );
