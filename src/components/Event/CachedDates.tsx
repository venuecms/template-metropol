import { cacheLife } from "next/cache";

import {
  formatDate,
  formatDateRange,
  formatTime,
  isMultiDayEvent,
} from "../utils";

// Cached because the date library's TZDate constructor reads the clock
// (`new Date()`) before setting the time it is given, which Next refuses while
// prerendering. The text depends only on these arguments, so it never goes
// stale.

export async function DateRange(props: Parameters<typeof formatDateRange>[0]) {
  "use cache";
  cacheLife("max");
  return formatDateRange(props);
}

export async function Time(props: Parameters<typeof formatTime>[0]) {
  "use cache";
  cacheLife("max");
  return formatTime(props);
}

/**
 * One end of an event's run: the time alone, or for an event running over
 * several days, the day it starts or ends.
 */
export async function TimesLabel({
  date,
  start,
  end,
  timeZone,
  locale,
}: {
  date: string;
  start: string;
  end?: string | null;
  timeZone?: string;
  locale: string;
}) {
  "use cache";
  cacheLife("max");
  return isMultiDayEvent({ start, end, timeZone })
    ? formatDate({ date, template: "d MMMM", timeZone, locale })
    : formatTime({ date, timeZone, locale });
}
