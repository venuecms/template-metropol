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

const render = async (event: VenueEvent, now?: Date, siteKey?: string) => {
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      <EventFeatured event={event} site={site} now={now} siteKey={siteKey} />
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

  it.each(["demo", "fylkingen"])(
    "sets the date and title on the background for %s",
    async (siteKey) => {
      const html = await render(
        featuredEvent("2026-11-28T20:00:00+01:00"),
        now,
        siteKey,
      );

      // A panel behind both, not lost to tailwind-merge on the title.
      expect(html.match(/\bgrain-panel(?![-\w])/g)).toHaveLength(2);
      expect(html).not.toContain("text-white");
      // Clickable, so it links to the event where it overhangs the picture.
      expect(html).toContain("pointer-events-auto");
      // The picture dithered.
      expect(html).toContain("[filter:url(#image-dither)]");
      // The title kept to one line, sized from its length to fit.
      expect(html).toContain("whitespace-nowrap");
      expect(html).toMatch(/font-size:min\(var\(--title-size\), calc\(/);
      // Held still on hover.
      expect(html).not.toContain("group-hover:scale-105");
    },
  );

  it("keeps the date and title white over the picture for other sites", async () => {
    const html = await render(
      featuredEvent("2026-11-28T20:00:00+01:00"),
      now,
      "metropol",
    );

    expect(html).not.toContain("grain-panel");
    expect(html).not.toContain("image-dither");
    expect(html).toContain("group-hover:scale-105");
    expect(html).toContain("text-white");
  });

  it("draws a card for the upcoming grid at the card's scale", async () => {
    const stream = await renderToReadableStream(
      <NextIntlClientProvider locale="en" messages={messages}>
        <EventFeatured
          event={featuredEvent("2026-11-28T20:00:00+01:00")}
          site={site}
          now={now}
          siteKey="fylkingen"
          variant="card"
        />
      </NextIntlClientProvider>,
    );
    await stream.allReady;
    const html = await new Response(stream).text();

    expect(html).toContain("aspect-video");
    // The title wraps rather than shrinking to one line: until the browser
    // finds its lines, one box, then a box a line (WrappedTitle).
    expect(html).not.toContain("--title-size");
    expect(html).toMatch(/<h2 class="group\/box[^"]*flex-col/);
    // The date and title under the picture, not over it: the text comes
    // after the picture's box closes, and nothing is set absolutely.
    expect(html.indexOf("A Featured Gig")).toBeGreaterThan(
      html.indexOf("aspect-video"),
    );
    expect(html).not.toMatch(/grain-panel[^"]*absolute/);
    // 0.625–0.875rem under the picture.
    const gap = Number(html.match(/padding-top:([\d.]+)rem/)?.[1]);
    expect(gap).toBeGreaterThanOrEqual(0.625);
    expect(gap).toBeLessThanOrEqual(0.875);
    // Each nudged right of the picture's left edge by 0.05–0.125rem.
    const nudges = [...html.matchAll(/margin-left:([\d.]+)rem/g)].map(
      ([, rem]) => Number(rem),
    );
    expect(nudges).toHaveLength(2);
    for (const rem of nudges) {
      expect(rem).toBeGreaterThanOrEqual(0.05);
      expect(rem).toBeLessThanOrEqual(0.125);
    }
    // The picture as a 2x2 grid of copies that follows the cursor, the
    // three repeats hidden from assistive technology.
    expect(html).toContain("var(--mx,0)");
    expect(html.match(/<div class="min-h-0"/g)).toHaveLength(4);
    expect(html.match(/<div class="min-h-0" aria-hidden="true"/g)).toHaveLength(
      3,
    );
    // Hovering a box grows its text, not the box.
    expect(html.match(/group-hover\/box:scale-\[1\.01\]/g)).toHaveLength(2);
    expect(html).not.toMatch(/grain-panel[^"]*scale-/);
    expect(html).toContain('href="/en/events/a-gig"');
  });

  it("shows a card's location across from its date, unless it's the venue's own", async () => {
    const renderCard = async (isDefault: boolean) => {
      const stream = await renderToReadableStream(
        <NextIntlClientProvider locale="en" messages={messages}>
          <EventFeatured
            event={featuredEvent("2026-11-28T20:00:00+01:00", {
              location: {
                isDefault,
                localizedContent: [
                  { siteId, locale: "en", title: "Kulturhuset" },
                ],
              },
            } as unknown as Partial<VenueEvent>)}
            site={site}
            now={now}
            siteKey="fylkingen"
            variant="card"
          />
        </NextIntlClientProvider>,
      );
      await stream.allReady;

      return new Response(stream).text();
    };

    const elsewhere = await renderCard(false);
    expect(elsewhere).toContain("Kulturhuset");
    // Nudged in from the right edge by 0.05–0.125rem.
    const nudge = Number(elsewhere.match(/margin-right:([\d.]+)rem/)?.[1]);
    expect(nudge).toBeGreaterThanOrEqual(0.05);
    expect(nudge).toBeLessThanOrEqual(0.125);

    expect(await renderCard(true)).not.toContain("Kulturhuset");
  });

  it("shows the site's icon in place of the grey fallback, on these sites", async () => {
    // No image: the featuredEvent default.
    const html = await render(
      featuredEvent("2026-11-28T20:00:00+01:00"),
      now,
      "fylkingen",
    );

    expect(html).toContain("url(/icon-fylkingen.svg)");
    // A clear pixel, not the SDK's grey image, so the icon shows through.
    expect(html).toContain('src="data:image/gif;base64,R0lGOD');
    // And no blurred placeholder over it (the SDK still passes its grey
    // blur along, unused).
    expect(html).toContain('placeholder="empty"');

    // Demo has its own.
    const demo = await render(
      featuredEvent("2026-11-28T20:00:00+01:00"),
      now,
      "demo",
    );
    expect(demo).toContain("url(/icon-demo.png)");
    expect(demo).not.toContain("icon-fylkingen.svg");

    // Other sites keep the SDK's own.
    const other = await render(
      featuredEvent("2026-11-28T20:00:00+01:00"),
      now,
      "metropol",
    );
    expect(other).not.toContain("icon-fylkingen.svg");
  });

  it("strikes a cancelled event's title on its growing text", async () => {
    const html = await render(
      featuredEvent("2026-11-28T20:00:00+01:00", { publishState: "CANCELLED" }),
      now,
      "fylkingen",
    );

    expect(html).toMatch(/inline-block[^"]*line-through/);
    // A featured event's text grows less than a card's.
    expect(html.match(/group-hover\/box:scale-\[1\.005\]/g)).toHaveLength(2);
  });
});
