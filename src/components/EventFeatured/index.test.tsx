import type { Site, Event as VenueEvent } from "@venuecms/sdk-next";
import { NextIntlClientProvider } from "next-intl";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it } from "vitest";

import messages from "@/lib/i18n/dictionaries/en.json";

import { EventFeatured } from "./index";

const siteId = "site-id";

const site: Site = {
  id: siteId,
  timeZone: "Europe/Bratislava",
  settings: {},
};

const featuredEvent = (
  startDate: string,
  overrides: Partial<VenueEvent> = {},
): VenueEvent =>
  ({
    id: "event-id",
    siteId,
    slug: "a-gig",
    startDate,
    endDate: startDate,
    hasTime: true,
    publishState: "PUBLISHED",
    image: null,
    artists: [],
    localizedContent: [{ siteId, locale: "en", title: "A Featured Gig" }],
    ...overrides,
  }) as unknown as VenueEvent;

const siteWithConfig = (config: Record<string, unknown>): Site =>
  ({
    ...site,
    settings: { publicSite: { template: { config } } },
  }) as unknown as Site;

const render = async (event: VenueEvent, now?: Date, onSite: Site = site) => {
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      <EventFeatured event={event} site={onSite} now={now} />
    </NextIntlClientProvider>,
  );
  await stream.allReady;

  return new Response(stream).text();
};

// Midday in Bratislava on 24 November.
const now = new Date("2026-11-24T12:00:00+01:00");

describe("EventFeatured", () => {
  it("links the title to the event", async () => {
    const html = await render(featuredEvent("2026-11-28T20:00:00+01:00"), now);

    expect(html).toContain("A Featured Gig");
    expect(html).toContain('href="/en/events/a-gig"');
  });

  it("says Tonight for an evening start today", async () => {
    const html = await render(featuredEvent("2026-11-24T20:00:00+01:00"), now);

    expect(html).toContain(">Tonight<");
  });

  it("says Today for a start before 5pm today", async () => {
    const html = await render(featuredEvent("2026-11-24T14:00:00+01:00"), now);

    expect(html).toContain(">Today<");
  });

  it("shows the date for any other day", async () => {
    const html = await render(featuredEvent("2026-11-28T20:00:00+01:00"), now);

    expect(html).toContain("Saturday 28 November");
    expect(html).not.toContain(">Tonight<");
  });

  it("shows the date when it has no request time to judge by", async () => {
    const html = await render(featuredEvent("2026-11-24T20:00:00+01:00"));

    expect(html).toContain("Tuesday 24 November");
  });

  it("says Cancelled in place of the date", async () => {
    const html = await render(
      featuredEvent("2026-11-24T20:00:00+01:00", { publishState: "CANCELLED" }),
      now,
    );

    expect(html).toContain(">Cancelled<");
    expect(html).not.toContain(">Tonight<");
  });

  describe("overlay", () => {
    const event = featuredEvent("2026-11-28T20:00:00+01:00");

    it("darkens at the default opacity when unset", async () => {
      expect(await render(event, now)).toContain("opacity:0.65");
    });

    it("darkens as much as the site sets", async () => {
      const html = await render(
        event,
        now,
        siteWithConfig({ featuredEvents: { featuredOverlayOpacity: 75 } }),
      );
      expect(html).toContain("opacity:0.75");
    });

    it("is left out when switched off", async () => {
      const html = await render(
        event,
        now,
        siteWithConfig({ featuredEvents: { showFeaturedOverlay: false } }),
      );
      expect(html).not.toContain("bg-[hsla(var(--tint))]");
    });

    // Where a site saved it before the Featured Events group existed.
    it("still reads the switch from the options group", async () => {
      const html = await render(
        event,
        now,
        siteWithConfig({ options: { showFeaturedOverlay: false } }),
      );
      expect(html).not.toContain("bg-[hsla(var(--tint))]");
    });
  });

  describe("duotone", () => {
    const event = featuredEvent("2026-11-28T20:00:00+01:00");

    it("is on by default", async () => {
      expect(await render(event, now)).toContain("venue-image-held");
    });

    it("is off when the site switches it off", async () => {
      const html = await render(
        event,
        now,
        siteWithConfig({ featuredEvents: { featuredDuotone: false } }),
      );
      expect(html).not.toContain("venue-image");
    });

    it("ignores the listing images' setting", async () => {
      const html = await render(
        event,
        now,
        siteWithConfig({ options: { imageDuotone: false } }),
      );
      expect(html).toContain("venue-image-held");
    });
  });

  describe("tint", () => {
    const event = featuredEvent("2026-11-28T20:00:00+01:00");

    it("takes the featured tint when one is set", async () => {
      const html = await render(
        event,
        now,
        siteWithConfig({ featuredEvents: { featuredTint: "#ff0000" } }),
      );
      expect(html).toContain("--tint:0, 100%, 50%, 1");
    });

    it("is black when none is set", async () => {
      expect(await render(event, now)).toContain("--tint:0, 0%, 0%, 1");
    });

    it("is black, not the site's tint, when only the site's tint is set", async () => {
      const html = await render(
        event,
        now,
        siteWithConfig({ options: { colorTint: "#ff0000" } }),
      );
      expect(html).toContain("--tint:0, 0%, 0%, 1");
    });

    it("is black for a value that is not a hex color", async () => {
      const html = await render(
        event,
        now,
        siteWithConfig({ featuredEvents: { featuredTint: "red" } }),
      );
      expect(html).toContain("--tint:0, 0%, 0%, 1");
    });
  });
});
