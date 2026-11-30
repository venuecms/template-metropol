import { getProfileEvents, getSite } from "@venuecms/sdk-next";
import { connection } from "next/server";

import { EventsGrid } from "@/components/EventList";
import { ShowAllEvents } from "@/components/HomePage/ShowAllEvents";
import { Skeleton } from "@/components/ui/Input/Skeleton";

export const ProfileEventList = async ({
  header,
  slug,
  filter,
  initial,
  showAllLabel,
}: {
  header: string;
  slug: string;
  filter?: { upcoming?: boolean; lt?: number; dir?: "asc" | "desc" };
  /**
   * How many events to show at first, the rest behind a button to show them
   * all (ShowAllEvents). All of them when not given.
   */
  initial?: number;
  /** That button's text, by its key in the `events` messages. */
  showAllLabel?: "show_all_events" | "show_all_past_events";
}) => {
  await connection();

  const [{ data: events }, { data: site }] = await Promise.all([
    getProfileEvents({ slug, limit: 60, ...filter }),
    getSite(),
  ]);

  if (!site) {
    return null;
  }

  const records = events?.records ?? [];
  const shown = initial === undefined ? records : records.slice(0, initial);
  const more = records.slice(shown.length);

  return records.length ? (
    <div className="flex flex-col gap-6">
      <h2 className="m-0 py-0 text-sm text-primary">{header}</h2>
      {/* The homepage's grid, so an artist's events look as they do there;
          the rest continue it, spaced as its rows are. */}
      <div className="flex flex-col gap-4">
        <EventsGrid events={shown} site={site} />
        {more.length ? (
          <ShowAllEvents label={showAllLabel}>
            <EventsGrid events={more} site={site} />
          </ShowAllEvents>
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
      <Skeleton className="w-1/4" />
      {/* Mirrors EventsGrid: image, date and title, three across. */}
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: numElements }).map((_, index) => (
          <div key={index} className="flex flex-col gap-2 pb-8">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="w-1/3" />
            <Skeleton className="w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
};
