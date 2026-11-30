import { getProfileEvents, getSite } from "@venuecms/sdk-next";
import { connection } from "next/server";

import { EventsGrid } from "@/components/EventList";

import { EventsGridSkeleton, TextLine } from "./EventsGridSkeleton";
import { MoreProfileEvents } from "./MoreProfileEvents";
import { PROFILE_EVENTS_PAGE, type ProfileEventsFilter } from "./profileEvents";

/**
 * An artist's upcoming or past events, in the homepage's grid.
 *
 * Given `initial` and `siteKey`, only that many load with the page, the
 * quicker for it, and the rest follow a page at a time behind "Show more past
 * events" (MoreProfileEvents), fetched ahead once the page has loaded.
 * Otherwise the first PROFILE_EVENTS_PAGE load with it, and the list stops
 * there.
 */
export const ProfileEventList = async ({
  header,
  slug,
  filter,
  initial,
  siteKey,
}: {
  /**
   * The list's heading, or, to say how many events there are in all, a
   * function giving it from that number.
   */
  header: string | ((count: number) => string);
  slug: string;
  filter?: ProfileEventsFilter;
  /** How many events to load with the page, the rest behind a button. */
  initial?: number;
  /** The site, for loading the rest (MoreProfileEvents). */
  siteKey?: string;
}) => {
  await connection();

  const paged = initial !== undefined && !!siteKey;
  const [{ data: events }, { data: site }] = await Promise.all([
    getProfileEvents({
      slug,
      limit: paged ? initial : PROFILE_EVENTS_PAGE,
      ...filter,
    }),
    getSite(),
  ]);

  if (!site) {
    return null;
  }

  const records = events?.records ?? [];
  // How many in all, where the API says: without, as many as came.
  const count = events?.count ?? records.length;

  return records.length ? (
    <div className="flex flex-col gap-6">
      <h2 className="m-0 py-0 text-sm text-primary">
        {typeof header === "string" ? header : header(count)}
      </h2>
      {/* The homepage's grid, so an artist's events look as they do there;
          the rest continue it, spaced as its rows are. */}
      <div className="flex flex-col gap-4">
        <EventsGrid events={records} site={site} />
        {paged && count > records.length ? (
          <MoreProfileEvents
            siteKey={siteKey}
            slug={slug}
            filter={filter ?? {}}
            // The first page of the rest is the API's first, less the events
            // already shown.
            page={0}
            skip={records.length}
            count={events?.count}
          />
        ) : null}
      </div>
    </div>
  ) : null;
};

export const ProfileEventListSkeleton = ({
  numElements = 2,
}: {
  numElements?: number;
}) => {
  return (
    <div className="flex flex-col gap-6">
      {/* The heading's line, at its size. */}
      <div className="text-sm">
        <TextLine className="w-1/4" />
      </div>
      <EventsGridSkeleton numElements={numElements} />
    </div>
  );
};
