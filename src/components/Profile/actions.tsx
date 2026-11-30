"use server";

import { getProfileEvents, getSite, setConfig } from "@venuecms/sdk-next";
import { setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { isSupportedLocale } from "@/lib/i18n";

import { EventsGrid } from "@/components/EventList";

import {
  PROFILE_EVENTS_PAGE,
  type ProfileEventsFilter,
  hasMore,
} from "./profileEvents";

/**
 * A later page of an artist's events, for "Show more past events"
 * (MoreProfileEvents): their cards, drawn here in the homepage's grid, and
 * whether there are more after them.
 *
 * Drawn on the server, not in the browser: the cards' pictures (the SDK's
 * VenueImage) only render on the server. And on the server the site's API
 * key stays there.
 *
 * Pages count from 0, of PROFILE_EVENTS_PAGE each; `skip` leaves out the
 * first events of the page, those the list already shows.
 */
export const loadProfileEvents = async ({
  siteKey,
  locale,
  slug,
  filter,
  page,
  skip = 0,
}: {
  siteKey: string;
  /** The page's language, for the cards' dates and words. */
  locale: string;
  slug: string;
  filter: ProfileEventsFilter;
  page: number;
  skip?: number;
}): Promise<{ grid: ReactNode; more: boolean }> => {
  // As setupSSR sets them for a page.
  setConfig({ siteKey });
  if (isSupportedLocale(locale)) setRequestLocale(locale);

  const [{ data }, { data: site }] = await Promise.all([
    getProfileEvents({ slug, limit: PROFILE_EVENTS_PAGE, page, ...filter }),
    getSite(),
  ]);
  const events = data?.records ?? [];
  if (!site) throw new Error("No site");

  return {
    grid: <EventsGrid events={events.slice(skip)} site={site} />,
    more: hasMore(data?.count, page, events.length),
  };
};
