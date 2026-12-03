import { getEvents, getSite } from "@venuecms/sdk-next";
import { connection } from "next/server";

import { EventFeatured } from "@/components/EventFeatured";

import {
  featuredEventsQuery,
  homepageFeaturedEvents,
  upcomingEventsQuery,
} from "./featured";

export async function FeaturedEventsContent({ locale }: { locale: string }) {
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
  const featuredEvents = homepageFeaturedEvents({
    featured: featured?.records ?? [],
    upcoming: upcoming?.records ?? [],
    now,
    timeZone: site.timeZone ?? undefined,
  });

  return (
    <>
      {featuredEvents.length ? (
        // Spaced by the body's side padding, as the gap under each image is.
        <div className="flex flex-col gap-6 pb-16 sm:gap-12">
          {featuredEvents.map((event, index) => (
            <EventFeatured
              key={event.id}
              event={event}
              site={site}
              now={now}
              first={index === 0}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}
