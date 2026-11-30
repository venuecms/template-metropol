"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { EventsGridSkeleton } from "./EventsGridSkeleton";
import { loadProfileEvents } from "./actions";
import { PROFILE_EVENTS_PAGE, type ProfileEventsFilter } from "./profileEvents";

/** At most two rows of the grid stand in for a page while it loads. */
const SKELETON_CARDS = 6;

/** A page's cards, drawn on the server, and whether more follow. */
type Batch = { grid: ReactNode; more: boolean };

/**
 * "Show more past events" under an artist's events: shows the next page of
 * them (loadProfileEvents, which draws their cards) in the same grid, with another of itself under it
 * while there are still more.
 *
 * Each page is fetched ahead, once the page around it has loaded, so a press
 * usually shows it at once; and since each next one mounts as its page is
 * shown, the page after is fetched then, ready for the next press. Pressed
 * before its page has arrived, it stands cards in its place until it does.
 * Should the fetch fail, the button comes back and a press tries again.
 *
 * Once shown, focus moves to the first of the new events, as the button it
 * was on is gone.
 */
export const MoreProfileEvents = ({
  siteKey,
  slug,
  filter,
  page,
  skip = 0,
  count,
}: {
  siteKey: string;
  slug: string;
  /** The list's filter, so the pages follow on from it. */
  filter: ProfileEventsFilter;
  /** The page this loads, counting from 0. */
  page: number;
  /** How many of the page's first events to leave out: those already shown. */
  skip?: number;
  /**
   * How many events there are in all, where the API says, so the cards
   * standing in for this page while it loads are no more than it holds.
   */
  count?: number;
}) => {
  const t = useTranslations("events");
  const locale = useLocale();
  const [batch, setBatch] = useState<Batch>();
  const [pressed, setPressed] = useState(false);
  const [failed, setFailed] = useState(false);
  const fetching = useRef<Promise<Batch> | null>(null);
  const grid = useRef<HTMLDivElement>(null);

  // Once per fetch: Next re-runs effects when it refreshes the page, which
  // would otherwise fetch it again.
  const fetchBatch = () => {
    fetching.current ??= loadProfileEvents({
      siteKey,
      locale,
      slug,
      filter,
      page,
      skip,
    })
      .then((next) => {
        setBatch(next);
        return next;
      })
      .catch((error) => {
        fetching.current = null;
        setFailed(true);
        throw error;
      });

    return fetching.current;
  };

  // Ahead of a press, once the page has loaded, so it doesn't hold that up.
  useEffect(() => {
    const ahead = () => void fetchBatch().catch(() => {});
    if (document.readyState === "complete") ahead();
    else window.addEventListener("load", ahead, { once: true });

    return () => window.removeEventListener("load", ahead);
    // Once, on mount: each of these fetches only the page it was given.
  }, []);

  const shown = pressed && batch;

  // Set by the press, so focus moves once, then, and not whenever Next
  // re-runs effects (see ShowAllEvents).
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!shown || !moveFocus.current) return;
    moveFocus.current = false;
    grid.current?.querySelector("a")?.focus();
  }, [shown]);

  if (shown) {
    return (
      <>
        <div ref={grid}>{batch.grid}</div>
        {batch.more ? (
          <MoreProfileEvents
            siteKey={siteKey}
            slug={slug}
            filter={filter}
            page={page + 1}
            count={count}
          />
        ) : null}
      </>
    );
  }

  // Pressed before its page arrived: cards where its events will land, as
  // many as are coming, up to two rows.
  if (pressed && !failed) {
    const start = page * PROFILE_EVENTS_PAGE + skip;
    const end = (page + 1) * PROFILE_EVENTS_PAGE;
    const coming = Math.min(
      (count === undefined ? end : Math.min(count, end)) - start,
      SKELETON_CARDS,
    );

    return (
      <div role="status" aria-label={t("loading")}>
        <EventsGridSkeleton numElements={Math.max(coming, 1)} />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        moveFocus.current = true;
        setFailed(false);
        setPressed(true);
        // Already under way, or done, unless the last try failed.
        fetchBatch().catch(() => setPressed(false));
      }}
      className="grain-panel self-start px-4 py-2 text-sm text-primary hover:brightness-110"
    >
      {t("show_more_past_events")}
    </button>
  );
};
