import {
  type Site,
  type Event as VenueEvent,
  getLocalizedContent,
} from "@venuecms/sdk-next";
import { useLocale, useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";

import { Link } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { templateConfigOf } from "@/lib/utils/templateConfig";

import { VenueImage } from "@/components/VenueImage";

import { formatDateRangeParts, sameDayLabel } from "../utils";
import { FillScreen } from "./FillScreen";
import { FitTitle } from "./FitTitle";
import { PointerTrackingCard } from "./PointerTrackingCard";
import { type Scatter, TITLE_INDENT, scatterFor } from "./scatter";

/**
 * Sites whose featured events set the date and title on the theme's
 * background, in its primary text colour, at a random spot over the picture
 * (ScatteredText), instead of white and centred.
 */
const BOXED_TEXT_SITES = new Set(["demo", "fylkingen"]);

/**
 * Each site's icon, shown in place of the SDK's grey blur while a picture
 * loads, or where there is none (VenueImage's `fallbackIcon`).
 */
const FALLBACK_ICONS: Record<string, string> = {
  demo: "/icon-demo.png",
  fylkingen: "/icon-fylkingen.svg",
};

export const scattersText = (siteKey?: string) =>
  !!siteKey && BOXED_TEXT_SITES.has(siteKey);

/**
 * A featured event on the homepage: the image filling the screen below the
 * header, in the listings' duotone, with the date and title centred over it
 * in white. The whole card links to the event.
 *
 * An event starting today reads "Tonight" from 5pm and "Today" before, in the
 * venue's zone, in place of its date. That needs `now`, which only a request
 * can supply; without it the date shows.
 */
export const EventFeatured = ({
  event,
  site,
  now,
  scatterSeed = "",
  first = true,
  siteKey,
  variant = "screen",
  className,
}: {
  event: VenueEvent;
  site: Site;
  /** The request's time, for "Today" and "Tonight". */
  now?: Date;
  /**
   * Picked once per request, so the scattered date and title land somewhere
   * new on each page load. Without it an event keeps one placement.
   */
  scatterSeed?: string;
  /**
   * Whether this is the first featured event, directly under the header: it
   * fills the screen below the header, and any after it fill a screen each.
   */
  first?: boolean;
  /** The site being rendered, for the styling only some sites take. */
  siteKey?: string;
  /**
   * `screen` fills the screen, as a featured event. `card` is a card in the
   * homepage's upcoming grid, on the sites that scatter their text: the same
   * picture at 16:9, with the date and title under it (CardText).
   */
  variant?: "screen" | "card";
  className?: string;
}) => {
  const locale = useLocale();
  const t = useTranslations("events");

  const { content } = getLocalizedContent(event?.localizedContent, locale);
  const isCancelled = event.publishState === "CANCELLED";
  const boxedText = scattersText(siteKey);
  // `showFeaturedOverlay` in public/_venue/config.schema.json. On unless set
  // to `false`, so sites whose config predates the setting keep the overlay.
  const showOverlay = templateConfigOf(site).showFeaturedOverlay !== false;
  const timeZone = site.timeZone ?? undefined;
  const displayImage =
    event.image ??
    event.relations?.parents?.[0]?.image ??
    event.artists?.find((artist) => !!artist.profile?.image)?.profile.image;

  const dayLabel = now
    ? sameDayLabel({
        start: event.startDate,
        hasTime: event.hasTime,
        now,
        timeZone,
      })
    : null;

  const { date, time } = formatDateRangeParts({
    start: event.startDate,
    end: event.endDate,
    withTime: event.hasTime,
    template: "EEEE d MMMM",
    timeZone: site.timeZone!,
    locale,
  });

  const label = isCancelled ? (
    t("cancelled")
  ) : dayLabel ? (
    t(dayLabel)
  ) : (
    <>
      {date}
      {/* Spaced the way the listings space it. */}
      {time ? <span className="ml-[3ch]">{time}</span> : null}
    </>
  );

  const scatter = scatterFor(`${event.id}:${scatterSeed}`);

  const image = (
    <VenueImage
      image={displayImage}
      aspect="fill"
      filter
      // The title is set against the tint, so it stays under the pointer.
      holdFilter
      withCredit={false}
      // The site's own icon while the picture loads, or in place of one.
      fallbackIcon={siteKey ? FALLBACK_ICONS[siteKey] : undefined}
      props={{
        // A card is half the page from `sm` up, as the grid's columns are.
        sizes: variant === "card" ? "(min-width: 640px) 50vw, 100vw" : "100vw",
      }}
    />
  );

  // The picture, and the screen over it.
  const picture = (
    <>
      {/* Clips the image's hover zoom (or a card's wrap) to the box, and
          only the image: the scattered date and title may run past its
          edges. */}
      <div className="h-full overflow-hidden">
        {variant === "card" ? (
          // Follows the cursor, wrapping on both axes (PointerTrackingCard
          // sets --mx and --my): a 2x2 grid of copies, twice the box each
          // way, shifted left and up by up to one copy. Dithered as it
          // moves, so the browser filters it once and slides the result;
          // the dither's dots travel with the picture. Held still for
          // readers who ask for reduced motion.
          <div className="grid h-[200%] w-[200%] grid-cols-2 grid-rows-2 [filter:url(#image-dither)] [transform:translate(calc(var(--mx,0)*-50%),calc(var(--my,0)*-50%))] motion-reduce:[transform:none]">
            {[0, 1, 2, 3].map((copy) => (
              <div
                key={copy}
                className="min-h-0"
                // The first is the picture; the rest repeat it.
                aria-hidden={copy > 0 || undefined}
              >
                {image}
              </div>
            ))}
          </div>
        ) : (
          // Scaled on hover as one with its duotone layer, so the tint grows
          // with the picture; skipped for readers who ask for reduced
          // motion. The sites that scatter their text instead hold the
          // picture still and dither it (ImageDitherFilter).
          <div
            className={cn(
              "h-full",
              boxedText
                ? "[filter:url(#image-dither)]"
                : "motion-safe:transition-transform motion-safe:duration-[2000ms] motion-safe:group-hover:scale-105",
            )}
          >
            {image}
          </div>
        )}
      </div>
      {/* A screen over the picture so the title reads against it: black
          at 50%. */}
      {showOverlay ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 bg-black/50"
        />
      ) : null}
    </>
  );

  if (variant === "card") {
    // The picture at 16:9, with the date and title under it; the whole card
    // links to the event.
    return (
      <div className={className}>
        <Link
          href={`/events/${event.slug}`}
          className="group block motion-safe:animate-slide-up"
        >
          <PointerTrackingCard className="relative aspect-video">
            {picture}
          </PointerTrackingCard>
          <CardText
            scatter={scatter}
            label={label}
            title={content.title}
            // Only where it isn't the venue's own, as the listings show it.
            location={
              event.location && !event.location.isDefault
                ? getLocalizedContent(event.location.localizedContent, locale)
                    .content.title
                : undefined
            }
            isCancelled={isCancelled}
          />
        </Link>
      </div>
    );
  }

  return (
    <FillScreen fromTop={first} className={className}>
      <Link
        href={`/events/${event.slug}`}
        className="group relative block h-full motion-safe:animate-slide-up"
      >
        {picture}
        {boxedText ? (
          <ScatteredText
            scatter={scatter}
            label={label}
            title={content.title}
            isCancelled={isCancelled}
          />
        ) : (
          // Over the image, and above its duotone layer. A soft shadow in the
          // tint keeps the white legible where the picture runs to white
          // itself.
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 px-6 text-center text-white [text-shadow:0_1px_16px_color-mix(in_srgb,hsla(var(--tint))_25%,transparent)] lg:gap-6">
            <span className="text-sm">{label}</span>
            <h2
              className={cn(
                "max-w-5xl text-balance text-xl lg:text-xxl",
                isCancelled && "line-through",
              )}
            >
              {content.title}
            </h2>
          </div>
        )}
      </Link>
    </FillScreen>
  );
};

/**
 * A date or title box's slight tilt, as Tailwind's rotation (`--angle`
 * through `rotate-[…]` in BOX) rather than an inline `transform`.
 */
const tilt = (angle: number) => ({ "--angle": `${angle}deg` }) as CSSProperties;

/** A date or title box: tilted (`tilt`), its text growing when hovered. */
const BOX = "group/box rotate-[var(--angle,0deg)]";

/**
 * A date or title box's text, which grows to 101% (100.5% on a featured
 * event) over a second while the box is hovered; the box itself, its
 * background and tilt stay as they are.
 *
 * An inline block, so it can scale. A line-through on the box wouldn't reach
 * into one, so a cancelled event's title strikes it here (`struck`).
 */
const GrowingText = ({
  children,
  featured = false,
  struck = false,
  truncate = false,
}: {
  children: ReactNode;
  /** A featured event's, which grows less, to 100.5%: its text is larger. */
  featured?: boolean;
  struck?: boolean;
  /**
   * Cut short with an ellipsis at its box's width. Here rather than on the
   * box, as an ellipsis doesn't reach into an inline block.
   */
  truncate?: boolean;
}) => (
  <span
    className={cn(
      "inline-block transition-transform duration-1000",
      truncate && "max-w-full truncate align-top",
      featured
        ? "group-hover/box:scale-[1.005]"
        : "group-hover/box:scale-[1.01]",
      struck && "line-through",
    )}
  >
    {children}
  </span>
);

/**
 * The date and title on the theme's background, placed at random over the
 * picture: the date above, the title below it and indented to its right.
 *
 * The pair is pinned at `x`% across and `y`% down an area reaching a little
 * past the picture, then pulled back by the same share of its own size, so
 * it stays whole inside that area. Each box always keeps part of itself over
 * the picture, because the area reaches past it by less than a box's own
 * padding (`px-4 py-2`): 1rem above and below, where every box is taller
 * than its 1rem of padding, and 2rem at the sides, where every box is wider
 * than its 2rem. On phones the sides reach only 1.5rem, the page's padding
 * there (`px-6` on <body>), so the pair never runs off the screen.
 *
 * The area around the pair lets the pointer through to the picture, but the
 * pair itself takes it, so it links to the event (the card's Link, which it
 * sits inside) even where it overhangs the picture.
 *
 * The title stays on one line, set smaller where it is too long to fit
 * (FitTitle). The area is a size container so the server render can
 * estimate that from the title's length, at about 0.55em a character.
 */
const ScatteredText = ({
  scatter,
  label,
  title,
  isCancelled,
}: {
  scatter: Scatter;
  label: ReactNode;
  title?: string | null;
  isCancelled: boolean;
}) => {
  const { x, y, titleIndent, titleGap, dateAngle, titleAngle } = scatter;
  // Capped at a quarter of the screen, so on a phone a long title keeps room
  // beside the indent.
  const indent = `min(${titleIndent}rem, 25vw)`;

  return (
    <div className="pointer-events-none absolute -inset-x-6 -inset-y-4 z-10 text-primary [container-type:inline-size] sm:-inset-x-8">
      <div
        className="pointer-events-auto absolute flex w-max max-w-full flex-col items-start text-left"
        style={{
          left: `${x}%`,
          top: `${y}%`,
          transform: `translate(-${x}%, -${y}%)`,
        }}
      >
        <span
          className={cn("grain-panel px-4 py-2 text-sm", BOX)}
          style={tilt(dateAngle)}
        >
          <GrowingText featured>{label}</GrowingText>
        </span>
        <FitTitle
          className={cn(
            "grain-panel max-w-5xl whitespace-nowrap px-4 py-2 text-xl [--title-size:var(--xl)] lg:text-xxl lg:[--title-size:var(--xxl)]",
            BOX,
          )}
          style={{
            // The room: the area less the indent, at most max-w-5xl.
            fontSize: estimatedTitleSize(
              `min(100cqw - ${indent}, 64rem)`,
              title,
            ),
            marginLeft: indent,
            marginTop: `${titleGap}rem`,
            ...tilt(titleAngle),
          }}
        >
          <GrowingText featured struck={isCancelled}>
            {title}
          </GrowingText>
        </FitTitle>
      </div>
    </div>
  );
};

/**
 * The server render's guess at a one-line title's size, before FitTitle
 * measures it: its full size (`--title-size`) or, for a long title, its room
 * less its padding (px-4) shared out at about 0.55em a character, whichever
 * is smaller. `width` is a CSS length, in terms of the size container
 * around the title.
 */
const estimatedTitleSize = (width: string, title?: string | null) =>
  `min(var(--title-size), calc((${width} - 2rem) / ${Math.max(title?.length ?? 0, 1) * 0.55}))`;

/**
 * The date and title under a card's picture in the upcoming grid: the date,
 * with the location across from it where it isn't the venue's own (see the
 * row's comment), then the title under it, each left-aligned with the picture but for a
 * small random nudge right, 0.05–0.125rem, `x` picking the date's and `y`
 * the title's, and 0.75rem under the picture give or take 0.125rem. Each
 * is tilted slightly, and both are at the `sm` text size, the title on one
 * line, set smaller where it is too long for the card's width (FitTitle).
 */
const CardText = ({
  scatter: {
    x,
    y,
    titleIndent,
    dateAngle,
    titleAngle,
    locationX,
    locationAngle,
  },
  label,
  title,
  location,
  isCancelled,
}: {
  scatter: Scatter;
  label: ReactNode;
  title?: string | null;
  /** The location's name, where the event isn't at the venue's own. */
  location?: string | null;
  isCancelled: boolean;
}) => {
  const nudge = (share: number) => `${0.05 + (share / 100) * 0.075}rem`;
  // The gap under the picture: 0.75rem, give or take 0.125rem. Drawn from
  // `titleIndent`, which a card has no other use for, taken as a share of
  // its range.
  const share =
    (titleIndent - TITLE_INDENT.min) / (TITLE_INDENT.max - TITLE_INDENT.min);
  const gap = `${0.625 + share * 0.25}rem`;

  return (
    <div
      // A size container, so the title's size can be estimated from its
      // width on the server.
      className="flex flex-col items-start text-left text-primary [container-type:inline-size]"
      style={{ paddingTop: gap }}
    >
      {/* The date, and across from it the location, right-aligned and
          nudged in from the right edge as the date is from the left. A long
          location is cut short rather than crowd the date. */}
      <div className="flex w-full items-start justify-between gap-4">
        <span
          className={cn(
            "grain-panel shrink-0 whitespace-nowrap px-4 py-2 text-sm",
            BOX,
          )}
          style={{
            marginLeft: nudge(x),
            ...tilt(dateAngle),
          }}
        >
          <GrowingText>{label}</GrowingText>
        </span>
        {location ? (
          <span
            className={cn("grain-panel min-w-0 px-4 py-2 text-sm", BOX)}
            style={{
              marginRight: nudge(locationX),
              ...tilt(locationAngle),
            }}
          >
            <GrowingText truncate>{location}</GrowingText>
          </span>
        ) : null}
      </div>
      <FitTitle
        className={cn(
          "grain-panel whitespace-nowrap px-4 py-2 text-sm [--title-size:var(--sm)]",
          BOX,
        )}
        style={{
          fontSize: estimatedTitleSize("100cqw", title),
          marginLeft: nudge(y),
          ...tilt(titleAngle),
        }}
      >
        <GrowingText struck={isCancelled}>{title}</GrowingText>
      </FitTitle>
    </div>
  );
};

/**
 * How much of a featured picture is the dithering, 0–1; the rest is the
 * picture as it was, with its duotone. 1 is the dithering alone.
 */
const DITHER_STRENGTH = 0.5;

/** An feColorMatrix that sets alpha to a colour's luminance (Rec. 709). */
const LUMINANCE_AS_ALPHA =
  "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.2126 0.7152 0.0722 0 0";

/**
 * The SVG filter featured pictures are dithered with on the sites that
 * scatter their text, once per page; they find it by id (`#image-dither`).
 * After https://ikesau.co/blog/dithering-with-css/, in its two-tone form.
 *
 * Every pixel ends up in one of the theme's two main colours: lighter parts
 * of the picture as dense dots of whichever of --background and --primary is
 * lighter, darker parts as sparse ones over the other. Which is lighter is
 * worked out here, from the colours themselves, as the default theme swaps
 * them with the reader's colour scheme; on a light theme the picture's
 * luminance is turned over first, so it never comes out as a negative.
 *
 * Luminance is compared with noise, kept just inside 0–1, so a dot lands
 * where the noise falls below the luminance and pure black or white stay
 * solid. The noise is kept narrow, for a contrasty picture. It takes the
 * picture with its duotone tint, so the tint's shading survives as dot
 * density rather than colour.
 */
export const ImageDitherFilter = () => (
  <svg
    aria-hidden
    width="0"
    height="0"
    className="pointer-events-none absolute"
  >
    <filter
      id="image-dither"
      x="0"
      y="0"
      width="100%"
      height="100%"
      colorInterpolationFilters="sRGB"
    >
      {/* Whether the background is the lighter colour: each one's
          luminance, as alpha, compared, and cut to 1 (it is) or 0. */}
      <feFlood style={{ floodColor: "hsla(var(--background))" }} />
      <feColorMatrix values={LUMINANCE_AS_ALPHA} result="backgroundLuminance" />
      <feFlood style={{ floodColor: "hsla(var(--primary))" }} />
      <feColorMatrix values={LUMINANCE_AS_ALPHA} result="primaryLuminance" />
      <feComposite
        in="backgroundLuminance"
        in2="primaryLuminance"
        operator="arithmetic"
        k2="1"
        k3="-1"
        k4="0.5"
      />
      <feComponentTransfer result="lightBackground">
        <feFuncA type="discrete" tableValues="0 1" />
      </feComponentTransfer>

      {/* The picture's luminance, as alpha, turned over on a light theme:
          L + s - 2Ls is L where s is 0 and 1 - L where s is 1. Dots then
          mark where the picture is nearer the primary colour. */}
      <feColorMatrix
        in="SourceGraphic"
        values={LUMINANCE_AS_ALPHA}
        result="luminance"
      />
      <feComposite
        in="luminance"
        in2="lightBackground"
        operator="arithmetic"
        k1="-2"
        k2="1"
        k3="1"
        result="tone"
      />

      {/* Off any whole or half multiple of a pixel: noise sampled in step
          with its own lattice, as at 1, 2 or 3 on 1x and 2x screens, goes
          almost flat and the picture comes out a hard threshold. */}
      <feTurbulence
        type="fractalNoise"
        baseFrequency="3.71"
        numOctaves={1}
        seed={2}
      />
      {/* Its red channel as alpha, squeezed about the middle to 0.75 of its
          own spread of roughly 0.25–0.75 (stretching it 2x, with -0.5,
          would fill 0–1 and track the picture's tones evenly). The narrower
          the noise, the more the dots crowd around mid-grey, so shadows fill
          in solid and highlights clear: a bold, poster-like picture, dithered
          mainly where it turns from dark to light. */}
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.75 0 0 0 0.125" />
      {/* Then kept to 0.01–0.99, so a solid tone never gains a stray dot
          and never loses one. */}
      <feComponentTransfer result="noise">
        <feFuncA type="linear" slope="0.98" intercept="0.01" />
      </feComponentTransfer>
      {/* Tone minus noise, plus a half... */}
      <feComposite
        in="tone"
        in2="noise"
        operator="arithmetic"
        k2="1"
        k3="-1"
        k4="0.5"
      />
      {/* ...cut at a half: a dot or not. */}
      <feComponentTransfer result="dots">
        <feFuncA type="discrete" tableValues="0 1" />
      </feComponentTransfer>

      {/* Primary-coloured dots over the background colour. */}
      <feFlood style={{ floodColor: "hsla(var(--primary))" }} />
      <feComposite in2="dots" operator="in" result="primaryDots" />
      <feFlood
        style={{ floodColor: "hsla(var(--background))" }}
        result="background"
      />
      <feMerge result="dithered">
        <feMergeNode in="background" />
        <feMergeNode in="primaryDots" />
      </feMerge>

      {/* Blended back with the picture as it was, for a subtler effect:
          DITHER_STRENGTH of the dithering, the rest the picture. */}
      <feComposite
        in="dithered"
        in2="SourceGraphic"
        operator="arithmetic"
        k2={DITHER_STRENGTH}
        k3={1 - DITHER_STRENGTH}
      />
    </filter>
  </svg>
);
