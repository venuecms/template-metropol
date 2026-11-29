import { getEvents, getSite } from "@venuecms/sdk-next";
import { connection } from "next/server";

import { templateConfigOf } from "@/lib/utils/templateConfig";

import {
  EventFeatured,
  ImageDitherFilter,
  scattersText,
} from "@/components/EventFeatured";
import { VenueImage } from "@/components/VenueImage";

import {
  featuredEventsQuery,
  homepageFeaturedEvents,
  upcomingEventsQuery,
} from "./featured";

export async function FeaturedEventsContent({
  siteKey,
}: {
  locale: string;
  siteKey: string;
}) {
  await connection();

  const [{ data: featured }, { data: upcoming }, { data: site }] =
    await Promise.all([
      getEvents(featuredEventsQuery),
      getEvents(upcomingEventsQuery),
      getSite(),
    ]);

  if (!site) return null;

  // Read after `connection()`, so it is the request's time rather than the
  // build's: "Today" and "Tonight", and which events are promoted for being
  // today, depend on it.
  const now = new Date();
  // Also per request, for the same reason: where the scattered date and
  // title land changes with each page load (BOXED_TEXT_SITES in EventFeatured).
  const scatterSeed = String(Math.random());
  const featuredEvents = homepageFeaturedEvents({
    featured: featured?.records ?? [],
    upcoming: upcoming?.records ?? [],
    now,
    timeZone: site.timeZone ?? undefined,
  });

  const templateSettings = templateConfigOf(site) as {
    showHeroImage?: boolean;
    noHeroOverlay?: boolean;
  };
  const { showHeroImage, noHeroOverlay } = templateSettings;
  const webSiteSettings = site.webSites ? site.webSites[0] : undefined;

  return (
    <>
      {showHeroImage ? (
        <div className="w-vw absolute left-0 top-0 -z-30 h-svh w-screen bg-red-300">
          <VenueImage aspect="video" image={webSiteSettings?.image} />
          {noHeroOverlay ? null : (
            <div className="absolute inset-0 bg-black/50" />
          )}
        </div>
      ) : null}
      {featuredEvents.length ? (
        // Spaced by the body's side padding, as the gap under each image is.
        <div className="flex flex-col gap-6 pb-16 sm:gap-12">
          {scattersText(siteKey) ? <ImageDitherFilter /> : null}
          {featuredEvents.map((event, index) => (
            <EventFeatured
              key={event.id}
              event={event}
              site={site}
              now={now}
              scatterSeed={scatterSeed}
              first={index === 0}
              siteKey={siteKey}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}
