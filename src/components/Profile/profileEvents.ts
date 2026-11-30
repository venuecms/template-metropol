/** How many of an artist's events a page holds, the first page included. */
export const PROFILE_EVENTS_PAGE = 60;

export type ProfileEventsFilter = {
  upcoming?: boolean;
  lt?: number;
  dir?: "asc" | "desc";
};

/**
 * Whether there are events after page `page` (counting from 0): by the total
 * the API gives, or, without one, by the page being full.
 */
export const hasMore = (
  count: number | undefined,
  page: number,
  length: number,
) =>
  count === undefined
    ? length === PROFILE_EVENTS_PAGE
    : (page + 1) * PROFILE_EVENTS_PAGE < count;
