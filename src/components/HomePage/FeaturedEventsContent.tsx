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
