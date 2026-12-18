import type { Site, Event as VenueEvent } from "@venuecms/sdk-next";
import { describe, expect, it } from "vitest";

import {
  eventStructuredData,
  jsonLdScriptContent,
  plainTextOf,
  siteOriginOf,
  structuredDateOf,
} from "./structuredData";

const origin = "https://example.org";

const site = {
  id: "site",
  name: "Example Hall",
  timeZone: "Europe/Stockholm",
  settings: { defaults: { currency: "SEK" } },
} as unknown as Site;

const localized = (locale: string, title: string, content = "") =>
  ({ siteId: "site", locale, title, content }) as never;

/** Shaped like the Venue API's event, with its structured data as it is. */
const eventWith = (overrides: Partial<VenueEvent> = {}): VenueEvent =>
  ({
    id: "event",
    siteId: "site",
    slug: "a-concert",
    startDate: "2026-12-17T18:00:00.000Z",
    endDate: "2026-12-17T22:00:00.000Z",
    hasTime: true,
    publishState: "PUBLISHED",
    image: { url: "sites/site/media/poster.jpg" },
    artists: [],
    localizedContent: [
      localized("en", "A Concert", "**Concert**\\\nDoors 19.00"),
      localized("sv", "En konsert", "**Konsert**\\\nDörrar 19.00"),
    ],
    tickets: [
      { name: "Member", price: 80, currency: "SEK", roles: [], order: 1 },
      { name: "Regular", price: 150, currency: "SEK", roles: [], order: 0 },
    ],
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Event",
      name: "En konsert",
      image: "sites/site/media/poster.jpg",
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: "The Hall",
        address: { "@type": "PostalAddress", addressCountry: "SE" },
      },
      performer: [{ "@type": "Person", name: "Someone" }],
      offers: [{ "@type": "Offer", price: "150", priceCurrency: "USD" }],
    },
    ...overrides,
  }) as VenueEvent;

const build = (event = eventWith(), locale = "en") =>
  eventStructuredData({ event, site, locale, origin });

describe("eventStructuredData", () => {
  it("has the name and description in the page's language, as plain text", () => {
    expect(build()).toMatchObject({
      name: "A Concert",
      description: "Concert Doors 19.00",
    });
    expect(build(eventWith(), "sv")).toMatchObject({
      name: "En konsert",
      description: "Konsert Dörrar 19.00",
    });
  });

  it("links to this page, with its language", () => {
    expect(build(eventWith(), "sv").url).toBe(
      "https://example.org/sv/events/a-concert",
    );
  });

  it("gives the image as a full URL", () => {
    expect(build().image).toBe(
      "https://example.org/media/sites%2Fsite%2Fmedia%2Fposter.jpg",
    );
  });

  it("writes times in the venue's zone", () => {
    expect(build()).toMatchObject({
      startDate: "2026-12-17T19:00:00+01:00",
      endDate: "2026-12-17T23:00:00+01:00",
    });
  });

  it("gives an event with no time a date alone", () => {
    expect(build(eventWith({ hasTime: false }))).toMatchObject({
      startDate: "2026-12-17",
      endDate: "2026-12-17",
    });
  });

  it("offers each ticket in its own currency, in ticket order", () => {
    expect(build().offers).toEqual([
      expect.objectContaining({
        name: "Regular",
        price: "150",
        priceCurrency: "SEK",
        url: "https://example.org/en/events/a-concert",
      }),
      expect.objectContaining({ name: "Member", price: "80" }),
    ]);
  });

  it("sends an offer to the ticket's own link when it has one", () => {
    const event = eventWith({
      tickets: [
        {
          name: "Regular",
          price: 100,
          currency: "SEK",
          externalLink: "https://tickets.example.com/a",
          roles: [],
        },
      ],
    });
    expect(build(event).offers).toEqual([
      expect.objectContaining({ url: "https://tickets.example.com/a" }),
    ]);
  });

  it("falls back to the site's currency, and leaves out offers with no tickets", () => {
    expect(
      build(eventWith({ tickets: [{ name: "Door", price: 0, roles: [] }] }))
        .offers,
    ).toEqual([expect.objectContaining({ price: "0", priceCurrency: "SEK" })]);
    expect(build(eventWith({ tickets: [] }))).not.toHaveProperty("offers");
  });

  it("names the site as the organizer", () => {
    expect(build().organizer).toEqual({
      "@type": "Organization",
      name: "Example Hall",
      url: "https://example.org/en",
    });
  });

  it("marks a cancelled event cancelled", () => {
    expect(build(eventWith({ publishState: "CANCELLED" })).eventStatus).toBe(
      "https://schema.org/EventCancelled",
    );
  });

  it("trims text and drops empty fields, nested ones included", () => {
    const event = eventWith({
      jsonLd: {
        location: {
          "@type": "Place",
          name: "The Hall ",
          address: {
            "@type": "PostalAddress",
            streetAddress: "Špitálska 61 ",
            addressRegion: "",
          },
        },
      },
    });
    expect(build(event).location).toEqual({
      "@type": "Place",
      name: "The Hall",
      address: { "@type": "PostalAddress", streetAddress: "Špitálska 61" },
    });
  });

  it("keeps the API's location and performers", () => {
    expect(build()).toMatchObject({
      location: { "@type": "Place", name: "The Hall" },
      performer: [{ "@type": "Person", name: "Someone" }],
    });
  });

  it("builds the location from the event when the API gave no data", () => {
    const event = eventWith({
      jsonLd: null,
      location: {
        siteId: "site",
        address: "2 Saltmätargatan",
        city: "Stockholm",
        zipCode: "111 60",
        country: "SE",
        lat: 59.3,
        lng: 18.1,
        localizedContent: [localized("en", "The Hall")],
      },
    });
    expect(build(event).location).toEqual({
      "@type": "Place",
      name: "The Hall",
      address: {
        "@type": "PostalAddress",
        streetAddress: "2 Saltmätargatan",
        addressLocality: "Stockholm",
        postalCode: "111 60",
        addressCountry: "SE",
      },
      geo: { "@type": "GeoCoordinates", latitude: 59.3, longitude: 18.1 },
    });
  });
});

describe("structuredDateOf", () => {
  it("follows summer time", () => {
    expect(
      structuredDateOf({
        date: "2027-06-01T17:00:00.000Z",
        hasTime: true,
        timeZone: "Europe/Stockholm",
      }),
    ).toBe("2027-06-01T19:00:00+02:00");
  });

  it("takes the venue's date for a late UTC time", () => {
    expect(
      structuredDateOf({
        date: "2027-02-26T23:30:00.000Z",
        hasTime: false,
        timeZone: "Europe/Stockholm",
      }),
    ).toBe("2027-02-27");
  });

  it("writes a zone behind UTC with a minus, and UTC itself as Z", () => {
    expect(
      structuredDateOf({
        date: "2027-01-15T01:30:00.000Z",
        hasTime: true,
        timeZone: "America/New_York",
      }),
    ).toBe("2027-01-14T20:30:00-05:00");
    expect(
      structuredDateOf({
        date: "2027-01-15T01:30:00.000Z",
        hasTime: true,
        timeZone: "UTC",
      }),
    ).toBe("2027-01-15T01:30:00Z");
  });

  it("keeps a half-hour offset", () => {
    expect(
      structuredDateOf({
        date: "2027-01-15T12:00:00.000Z",
        hasTime: true,
        timeZone: "Asia/Kolkata",
      }),
    ).toBe("2027-01-15T17:30:00+05:30");
  });

  it("never reads the clock, which Next refuses while prerendering", () => {
    const RealDate = Date;
    let clockReads = 0;
    globalThis.Date = class extends RealDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) clockReads++;
        super(...(args as [string]));
      }
    } as DateConstructor;
    try {
      structuredDateOf({
        date: "2027-06-01T17:00:00.000Z",
        hasTime: true,
        timeZone: "Europe/Bratislava",
      });
    } finally {
      globalThis.Date = RealDate;
    }
    expect(clockReads).toBe(0);
  });
});

describe("plainTextOf", () => {
  it("undoes Markdown escapes", () => {
    expect(plainTextOf("Instagram @mariiaart\\_ \\*not bold\\*")).toBe(
      "Instagram @mariiaart_ *not bold*",
    );
  });

  it("drops Markdown, line-break backslashes included", () => {
    expect(plainTextOf("**Konsert**\\\n**Biljetter\\\nDörrar 19.00**")).toBe(
      "Konsert Biljetter Dörrar 19.00",
    );
  });
});

describe("siteOriginOf", () => {
  const headersOf = (values: Record<string, string>) => ({
    get: (name: string) => values[name] ?? null,
  });

  it("uses the site's Base URL first", () => {
    const withBaseUrl = {
      ...site,
      settings: { publicSite: { baseUrl: "https://fylkingen.se/" } },
    } as Site;
    expect(siteOriginOf(withBaseUrl, headersOf({ host: "other.test" }))).toBe(
      "https://fylkingen.se",
    );
  });

  it("adds https to a Base URL typed without it", () => {
    const withBareBaseUrl = {
      ...site,
      settings: { publicSite: { baseUrl: " metropolbratislava.sk/ " } },
    } as Site;
    expect(siteOriginOf(withBareBaseUrl, headersOf({}))).toBe(
      "https://metropolbratislava.sk",
    );
  });

  it("falls back to the request's host", () => {
    expect(siteOriginOf(site, headersOf({ host: "example.org" }))).toBe(
      "https://example.org",
    );
    expect(
      siteOriginOf(site, headersOf({ host: "fylkingen.localhost:3000" })),
    ).toBe("http://fylkingen.localhost:3000");
  });

  it("gives a public host https, whatever protocol was forwarded", () => {
    expect(
      siteOriginOf(
        site,
        headersOf({
          host: "metropolbratislava.sk",
          "x-forwarded-proto": "http",
        }),
      ),
    ).toBe("https://metropolbratislava.sk");
  });
});

describe("jsonLdScriptContent", () => {
  it("cannot close its script tag", () => {
    expect(jsonLdScriptContent({ name: "</script><b>" })).toBe(
      '{"name":"\\u003c/script>\\u003cb>"}',
    );
  });
});
