import { type Event, type Site, getLocalizedContent } from "@venuecms/sdk-next";
import { useLocale, useTranslations } from "next-intl";
import { ReactNode } from "react";

import { Link } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { listingOverlayOpacity } from "@/lib/utils/overlay";
import { templateConfigOf } from "@/lib/utils/templateConfig";

import { VenueImage, type VenueImageAspect } from "@/components/VenueImage";

import { EventDate } from "../EventDate";
import { LocationLink } from "../LocationLink";

export const EventsList = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        "flex flex-col gap-x-8 text-sm sm:grid sm:grid-flow-row sm:grid-cols-2",
        className,
      )}
    >
      {children}
    </div>
  );
};

/**
 * The `sizes` for an image filling one column of an events grid laid across
 * the page: one column on phones, two from `sm`, `columns` from `lg`. Worked
 * from the body's side padding (1.5rem, 3rem from `sm`), its 96rem cap and the
 * grid's 2rem gap, so the browser fetches a file the width the card is drawn
 * rather than the width of the screen.
 */
export const gridImageSizes = (columns: 3 | 4) => {
  const gaps = (columns - 1) * 32;
  const widest = Math.floor((1536 - 96 - gaps) / columns);
  return [
    `(min-width: 1536px) ${widest}px`,
    `(min-width: 1024px) calc((100vw - ${96 + gaps}px) / ${columns})`,
    "(min-width: 640px) calc((100vw - 128px) / 2)",
    "calc(100vw - 48px)",
  ].join(", ");
};

/** `sizes` for a listing image at its own width: 20rem from `sm`. */
const LIST_IMAGE_SIZES = "(min-width: 640px) 320px, calc(100vw - 48px)";

/**
 * The homepage's event grid: three columns with images from `sm` up, one on
 * phones, each card sliding up in turn as the grid appears. Shared so a page
 * typed as an event listing draws its records exactly as the homepage does.
 */
export const EventsGrid = ({
  events,
  site,
  className,
  imageAspect,
  imageSizes = gridImageSizes(3),
}: {
  events: Event[];
  site: Site;
  className?: string;
  /** The cards' image ratio; 16:9 unless given. */
  imageAspect?: VenueImageAspect;
  /** The images' `sizes`; three columns' worth unless given. */
  imageSizes?: string;
}) => (
  <EventsList className={cn("gap-y-4 lg:grid-cols-3", className)}>
    {events.map((event, index) => (
      <div
        key={event.id}
        className="motion-safe:animate-slide-up"
        // Staggered so the grid fills in card by card, capped so a long
        // grid is all in within a second rather than trickling for several.
        style={{ animationDelay: `${Math.min(index, 10) * 80}ms` }}
      >
        <ListEvent
          event={event}
          site={site}
          withImage
          imageClassName="sm:w-full"
          imageAspect={imageAspect}
          imageSizes={imageSizes}
          imageCredit={false}
          locationToEvent
          locationNameOnly
        />
      </div>
    ))}
  </EventsList>
);

export const ListEvent = ({
  event,
  site,
  withImage,
  withTime = true,
  dateTemplate,
  className,
  imageClassName,
  imageAspect = "video",
  imageSizes,
  imageCredit = true,
  locationToEvent = false,
  locationNameOnly = false,
}: {
  event: Event;
  site: Site;
  withImage?: boolean;
  withTime?: boolean;
  dateTemplate?: string;
  className?: string;
  /** Merged over the image wrapper, e.g. `sm:w-full` to fill a grid cell. */
  imageClassName?: string;
  /** The image's ratio; 16:9 unless given. */
  imageAspect?: VenueImageAspect;
  /**
   * The image's `sizes`, for the browser to pick a file the width it is
   * drawn. Unless given, its own width: 20rem from `sm`. A caller that widens
   * the image with `imageClassName` passes the width it gives it; left out
   * there, it falls back to the full screen width.
   */
  imageSizes?: string;
  /** Whether the image shows its photo credit; the grid turns it off. */
  imageCredit?: boolean;
  /** Whether the location links to the event page instead of its map. */
  locationToEvent?: boolean;
  /** Whether the location shows its name alone, without city or country. */
  locationNameOnly?: boolean;
}) => {
  const locale = useLocale();
  const t = useTranslations("events");
  const { artists } = event;
  const { content } = getLocalizedContent(event.localizedContent, locale);
  const isCancelled = event.publishState === "CANCELLED";
  // `listingOverlayOpacity` in public/_venue/config.schema.json's Options.
  const overlayOpacity = listingOverlayOpacity(templateConfigOf(site));
  const displayImage =
    event.image ??
    event.relations?.parents?.[0]?.image ??
    artists?.find((artist) => !!artist.profile?.image)?.profile.image;

  return (
    <div className={cn("flex break-inside-avoid flex-col pb-8", className)}>
      {withImage ? (
        <div
          className={cn("w-full pb-3 sm:w-80 sm:max-w-full", imageClassName)}
        >
          {/* The title below is the card's one link for keyboards and screen
              readers; this one, like the date's, is there for the pointer.
              Several links to one page with different names read as several
              destinations. */}
          <Link href={`/events/${event.slug}`} aria-hidden tabIndex={-1}>
            <VenueImage
              image={displayImage}
              aspect={imageAspect}
              filter
              withCredit={imageCredit}
              overlayOpacity={overlayOpacity}
              props={{
                sizes:
                  imageSizes ??
                  (imageClassName ? "100vw" : LIST_IMAGE_SIZES),
              }}
            />
          </Link>
        </div>
      ) : null}
      <div className="flex flex-col">
        {event.startDate ? (
          <EventDate
            href={`/events/${event.slug}`}
            start={event.startDate}
            end={event.endDate}
            withTime={withTime && event.hasTime}
            template={dateTemplate}
            timeZone={site.timeZone!}
            locale={locale}
          />
        ) : null}
        <div
          className={cn(
            "text-balance text-primary hover:brightness-150",
            isCancelled && "line-through",
          )}
        >
          <Link href={`/events/${event.slug}`}>{content.title}</Link>
        </div>
        {event.location && !event.location.isDefault ? (
          <LocationLink
            location={event.location}
            href={locationToEvent ? `/events/${event.slug}` : undefined}
            nameOnly={locationNameOnly}
          />
        ) : null}
        {isCancelled ? <div className="">{t("cancelled")}</div> : null}
      </div>
    </div>
  );
};
