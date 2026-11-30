/**
 * An artist's events: on the sites that ask (`initial`), only the first few
 * load with the page, the rest behind "Show more past events"; otherwise a
 * page of them, all shown.
 *
 * `connection()` is stubbed because the list calls it to opt out of the
 * prerender, and outside a Next request scope it throws.
 */
import type { Event as VenueEvent } from "@venuecms/sdk-next";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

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

/** The artist's events, and what the list asked the API for. */
let all: number[];
let total: number | undefined;
const requests: { limit?: number | null }[] = [];

vi.mock("@venuecms/sdk-next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@venuecms/sdk-next")>()),
  getProfileEvents: async (params: { limit?: number | null }) => {
    requests.push(params);

    return {
      data: {
        records: all.slice(0, params.limit ?? undefined).map(event),
        count: total,
      },
    };
  },
  getSite: async () => ({
    data: { id: siteId, timeZone: "Europe/Stockholm", settings: {} },
  }),
}));

beforeEach(() => {
  all = [1, 2, 3, 4, 5];
  total = 5;
  requests.length = 0;
});

const render = async (node: ReactNode) => {
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );
  await stream.allReady;

  return new Response(stream).text();
};

describe("ProfileEventList", () => {
  it("loads only the first three, the rest behind Show more past events", async () => {
    total = 129;
    const html = await render(
      await ProfileEventList({
        header: (n) => `${n} past events`,
        slug: "artist",
        filter: { lt: 1, dir: "desc" },
        initial: 3,
        siteKey: "fylkingen",
      }),
    );

    // Asked for three, so the page is quicker to load.
    expect(requests).toEqual([
      expect.objectContaining({ limit: 3, lt: 1, dir: "desc" }),
    ]);
    expect(html.match(/Gig \d/g)).toEqual(["Gig 1", "Gig 2", "Gig 3"]);
    // Headed with how many in all.
    expect(html).toContain(">129 past events</h2>");
    expect(html.match(/Show more past events/g)).toHaveLength(1);
  });

  it("has no button where the first three are all there are", async () => {
    all = [1, 2, 3];
    total = 3;
    const html = await render(
      await ProfileEventList({
        header: "Past",
        slug: "artist",
        initial: 3,
        siteKey: "fylkingen",
      }),
    );

    expect(html.match(/Gig \d/g)).toHaveLength(3);
    expect(html).not.toMatch(/Show more/i);
  });

  it("shows a page of them all, and no button, without `initial`", async () => {
    const html = await render(
      await ProfileEventList({ header: "Past", slug: "artist" }),
    );

    expect(requests).toEqual([expect.objectContaining({ limit: 60 })]);
    expect(html.match(/Gig \d/g)).toHaveLength(5);
    expect(html).not.toMatch(/Show more/i);
  });
});
