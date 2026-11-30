/**
 * An artist's past events, three at first and the rest behind "Show all past
 * events" on the sites that ask for it (`initial`).
 *
 * `connection()` is stubbed because the list calls it to opt out of the
 * prerender, and outside a Next request scope it throws.
 */
import type { Event as VenueEvent } from "@venuecms/sdk-next";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import messages from "@/lib/i18n/dictionaries/en.json";

import { ProfileEventList } from "./ProfileEventList";

vi.mock("next/server", () => ({ connection: async () => {} }));

const siteId = "site-id";

const event = (n: number) =>
  ({
    id: `event-${n}`,
    siteId,
    slug: `gig-${n}`,
    startDate: "2025-11-28T20:00:00+01:00",
    endDate: "2025-11-28T20:00:00+01:00",
    hasTime: true,
    publishState: "PUBLISHED",
    image: null,
    artists: [],
    localizedContent: [{ siteId, locale: "en", title: `Gig ${n}` }],
  }) as unknown as VenueEvent;

vi.mock("@venuecms/sdk-next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@venuecms/sdk-next")>()),
  getProfileEvents: async () => ({
    data: { records: [1, 2, 3, 4, 5].map(event) },
  }),
  getSite: async () => ({
    data: { id: siteId, timeZone: "Europe/Stockholm", settings: {} },
  }),
}));

const render = async (node: ReactNode) => {
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );
  await stream.allReady;

  return new Response(stream).text();
};

/** The events' titles, split at the hidden rest. */
const split = (html: string) => {
  const hidden = html.indexOf('class="hidden"');
  const before = hidden === -1 ? html : html.slice(0, hidden);

  return {
    shown: before.match(/Gig \d/g) ?? [],
    rest: hidden === -1 ? [] : (html.slice(hidden).match(/Gig \d/g) ?? []),
  };
};

describe("ProfileEventList", () => {
  it("shows the first three, the rest behind Show all past events", async () => {
    const html = await render(
      await ProfileEventList({
        header: "Past",
        slug: "artist",
        initial: 3,
        showAllLabel: "show_all_past_events",
      }),
    );

    expect(split(html).shown).toEqual(["Gig 1", "Gig 2", "Gig 3"]);
    expect(split(html).rest).toEqual(["Gig 4", "Gig 5"]);
    expect(html).toContain("Show all past events");
  });

  it("shows them all, and no button, without `initial`", async () => {
    const html = await render(
      await ProfileEventList({ header: "Past", slug: "artist" }),
    );

    expect(split(html).shown).toHaveLength(5);
    expect(html).not.toMatch(/Show all/i);
  });
});
