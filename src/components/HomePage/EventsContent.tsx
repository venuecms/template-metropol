import { type Event, getEvents, getSite } from "@venuecms/sdk-next";
import { ArrowRight } from "lucide-react";
import { connection } from "next/server";

import { Link } from "@/lib/i18n";

import { EventFeatured, scattersText } from "@/components/EventFeatured";
import { EventsGrid } from "@/components/EventList";
import { TranslatedText } from "@/components/TranslatedText";
import { FullWidthLayout } from "@/components/layout";

import { ShowAllEvents } from "./ShowAllEvents";
import {
  GRID_SIZE,
  allUpcomingEventsQuery,
  featuredEventsQuery,
  homepageFeaturedEvents,
  upcomingEventsQuery,
} from "./featured";

/** The featured-card grid's layout, shared by its rest under the button. */
const CARD_GRID = "grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-12";

export async function EventsContent({ siteKey }: { siteKey: string }) {
  await connection();

  const scatters = scattersText(siteKey);
  const [{ data: upcoming }, { data: featured }, { data: site }, all] =
    await Promise.all([
      getEvents(upcomingEventsQuery),
      getEvents(featuredEventsQuery),
      getSite(),
      // On the sites that style the grid as featured cards, every upcoming
      // event, for "Show All Events": as many as the events page lists.
      scatters ? getEvents(allUpcomingEventsQuery) : null,
    ]);

  if (!site) {
    return null;
  }

  // Read after `connection()`, so it is the request's time: "Today" and
  // "Tonight" on the scattered cards, and which events are promoted.
  const now = new Date();
  // Per request, so the scattered cards' dates and titles land somewhere new
  // on each page load, as the featured events' do.
  const scatterSeed = String(Math.random());

  // Featured events, and any starting today, are already shown full screen
  // above the grid. Picked by the same rule as the section above, so the two
  // agree on which events are promoted.
  const featuredIds = new Set(
    homepageFeaturedEvents({
      featured: featured?.records ?? [],
      upcoming: upcoming?.records ?? [],
      now,
      timeZone: site.timeZone ?? undefined,
    }).map(({ id }) => id),
  );
  const notFeatured = (events: Event[] = []) =>
    events.filter(({ id }) => !featuredIds.has(id));
  const records = notFeatured(upcoming?.records).slice(0, GRID_SIZE);
  // Those after the grid, by id, so none shows twice should the two lists
  // disagree.
  const shownIds = new Set(records.map(({ id }) => id));
  const more = notFeatured(all?.data?.records).filter(
    ({ id }) => !shownIds.has(id),
  );
  const card = (event: Event) => (
    <EventFeatured
      key={event.id}
      event={event}
      site={site}
      now={now}
      scatterSeed={scatterSeed}
      siteKey={siteKey}
      variant="card"
    />
  );

  return (
    <>
      {records.length ? (
        <FullWidthLayout>
          <section className="flex flex-col gap-3">
            {scatters ? (
              // Styled as the featured events are, as 16:9 cards in two
              // columns from `sm` up, spaced by the body's side padding, and
              // the rest behind "Show All Events", continuing the grid.
              <div className="flex flex-col gap-8 sm:gap-12">
                <div className={CARD_GRID}>{records.map(card)}</div>
                {more.length ? (
                  <ShowAllEvents className={CARD_GRID}>
                    {more.map(card)}
                  </ShowAllEvents>
                ) : null}
              </div>
            ) : (
              <EventsGrid events={records} site={site} />
            )}
            {/* Not on the sites that style the grid as featured cards. */}
            {records.length >= GRID_SIZE && !scatters ? (
              <Link
                className="flex w-full items-center gap-2 hover:brightness-125"
                href="/events"
              >
                <ArrowRight className="h-4" />{" "}
                <TranslatedText
                  namespace="events"
                  text="see_all_upcoming_events"
                />
              </Link>
            ) : null}
          </section>
        </FullWidthLayout>
      ) : null}
    </>
  );
}
