import { tzOffset } from "@date-fns/tz";
import {
  type LocationSlim,
  type Site,
  type Event as VenueEvent,
  getLocalizedContent,
} from "@venuecms/sdk-next";
import { format } from "date-fns";
import removeMarkdown from "remove-markdown";

import { getPublicImage } from "@/components/utils/image";

type JsonLd = Record<string, unknown>;

const SCHEMA = "https://schema.org";

/**
 * The site's own address, with no trailing slash: the Base URL in its
 * settings, as the RSS feeds use, or else the host the request came in on.
 *
 * A public host is always given https. The forwarded protocol can't be trusted
 * for it: the dev server, and a proxy that ends TLS in front of the app, both
 * report http for a site its visitors reach over https.
 */
export const siteOriginOf = (
  site: Site,
  requestHeaders: { get: (name: string) => string | null },
): string | undefined => {
  // Typed in the site's settings, so taken as https when the protocol was
  // left off ("metropolbratislava.sk").
  const configured = site.settings.publicSite?.baseUrl?.trim();
  if (configured) {
    const withProtocol = /^https?:\/\//i.test(configured)
      ? configured
      : `https://${configured.replace(/^\/+/, "")}`;
    return withProtocol.replace(/\/+$/, "");
  }

  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (!host) {
    return undefined;
  }

  const protocol = /(^|\.)localhost(:|$)/.test(host) ? "http" : "https";
  return `${protocol}://${host}`;
};

/**
 * A schema.org date for an event. An event with a time keeps it, written in
 * the venue's zone with its offset (2026-12-17T19:00:00+01:00), so it reads as
 * the time on the poster. One saved without a time is a date alone: its stored
 * time is a placeholder, and Google would show it as a real start time.
 *
 * Worked from the zone's offset rather than a TZDate, whose constructor reads
 * the clock (`new Date()`) whatever it is given, which Next refuses while
 * prerendering.
 */
export const structuredDateOf = ({
  date,
  hasTime,
  timeZone,
}: {
  date: string;
  hasTime: boolean;
  timeZone?: string;
}): string => {
  const instant = new Date(date);
  if (!timeZone) {
    return format(instant, hasTime ? "yyyy-MM-dd'T'HH:mm:ssXXX" : "yyyy-MM-dd");
  }

  const offset = tzOffset(timeZone, instant);
  // The venue's wall clock, read off the UTC fields.
  const wall = new Date(instant.getTime() + offset * 60_000).toISOString();
  const day = wall.slice(0, 10);
  if (!hasTime) {
    return day;
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const zone =
    offset === 0
      ? "Z"
      : `${offset < 0 ? "-" : "+"}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
  return `${day}T${wall.slice(11, 19)}${zone}`;
};

/**
 * Markdown's escapable characters, each held as a private-use character while
 * the Markdown is removed, so an escaped one (`@name\_`, `\*`) is kept as
 * typed: removing the Markdown would otherwise leave the backslash in, or
 * still read `\*word\*` as emphasis and drop the asterisks.
 */
const ESCAPE_BASE = 0xe000;
const hideEscapes = (markdown: string) =>
  markdown.replace(/\\([\\`*_{}[\]()#+\-.!|~<>])/g, (_, char: string) =>
    String.fromCharCode(ESCAPE_BASE + char.charCodeAt(0)),
  );
const restoreEscapes = (text: string) =>
  text.replace(/[-]/g, (held) =>
    String.fromCharCode(held.charCodeAt(0) - ESCAPE_BASE),
  );

/**
 * Event text as one plain paragraph, with Markdown escapes undone. A Markdown
 * hard line break (a backslash at the end of a line) is joined with a space
 * first: removing the Markdown leaves the backslash itself in the text
 * otherwise, and misses bold that runs across the break, as
 * `**Tickets at the door\` / `Doors 19.00**` does.
 */
export const plainTextOf = (markdown: string): string =>
  restoreEscapes(removeMarkdown(hideEscapes(markdown.replace(/\\\r?\n/g, " "))))
    .replace(/\s+/g, " ")
    .trim();

const absoluteUrl = (origin: string, path: string) =>
  /^https?:\/\//i.test(path) ? path : `${origin}${path}`;

/** A Place for a location the API gave no structured data for. */
const placeOf = (location: LocationSlim, locale: string): JsonLd => {
  const { content } = getLocalizedContent(location.localizedContent, locale);
  const address = {
    "@type": "PostalAddress",
    streetAddress: [location.address, location.address2]
      .filter(Boolean)
      .join(", "),
    addressLocality: location.city,
    addressRegion: location.region ?? location.state,
    postalCode: location.zipCode,
    addressCountry: location.country,
  };

  return {
    "@type": "Place",
    name: content?.title?.trim() || location.address,
    address: Object.fromEntries(
      Object.entries(address).filter(([, value]) => value),
    ),
    ...(location.lat != null && location.lng != null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: location.lat,
            longitude: location.lng,
          },
        }
      : {}),
  };
};

/**
 * The schema.org Event Google reads for rich results, for one event page.
 * https://developers.google.com/search/docs/appearance/structured-data/event
 *
 * Starts from the structured data the Venue API builds for the event, and
 * replaces the fields it gets wrong or leaves out:
 *
 * - name and description in the page's language (the API's are always in
 *   the site's default language), as plain text;
 * - url: this page, with its language;
 * - image: a full URL (the API gives a storage path);
 * - dates in the venue's zone, and a date alone for an event with no time;
 * - offers from the tickets, in each ticket's own currency (the API says USD);
 * - organizer: the site;
 * - eventStatus: cancelled for a cancelled event.
 *
 * Location, performers and attendance mode are the API's. With no API data,
 * the location is built from the event's own.
 */
export const eventStructuredData = ({
  event,
  site,
  locale,
  origin,
}: {
  event: VenueEvent;
  site: Site;
  locale: string;
  origin: string;
}): JsonLd => {
  const api: JsonLd = event.jsonLd ?? {};
  const timeZone = site.timeZone ?? undefined;
  const { content } = getLocalizedContent(event.localizedContent, locale);
  const pageUrl = `${origin}/${locale}/events/${event.slug}`;

  const name = content?.title?.trim() || api.name;
  const descriptionSource =
    content?.metaDescription || content?.shortContent || content?.content;
  const description = descriptionSource
    ? plainTextOf(descriptionSource)
    : api.description;

  // The image the page itself shows: the event's, else its parent event's,
  // else the first artist's with one.
  const image =
    event.image ??
    event.relations?.parents?.[0]?.image ??
    event.artists?.find(({ profile }) => !!profile?.image)?.profile.image;
  const imagePath = image && getPublicImage(image);

  const offers = [...(event.tickets ?? [])]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((ticket) => {
      const { content: ticketContent } = getLocalizedContent(
        ticket.localizedContent,
        locale,
      );
      const currency = ticket.currency || site.settings.defaults?.currency;
      return {
        "@type": "Offer",
        name: ticketContent?.title?.trim() || ticket.name,
        price: String(ticket.price),
        ...(currency ? { priceCurrency: currency } : {}),
        url: ticket.externalLink || pageUrl,
        availability: `${SCHEMA}/InStock`,
      };
    });

  const location =
    api.location ??
    (event.location ? placeOf(event.location, locale) : undefined);

  const data: JsonLd = {
    ...api,
    "@context": SCHEMA,
    "@type": "Event",
    name,
    description,
    url: pageUrl,
    image: imagePath ? absoluteUrl(origin, imagePath) : undefined,
    startDate: structuredDateOf({
      date: event.startDate,
      hasTime: event.hasTime,
      timeZone,
    }),
    endDate: event.endDate
      ? structuredDateOf({
          date: event.endDate,
          hasTime: event.hasTime,
          timeZone,
        })
      : undefined,
    eventStatus:
      event.publishState === "CANCELLED"
        ? `${SCHEMA}/EventCancelled`
        : (api.eventStatus ?? `${SCHEMA}/EventScheduled`),
    eventAttendanceMode:
      api.eventAttendanceMode ?? `${SCHEMA}/OfflineEventAttendanceMode`,
    location,
    offers: offers.length ? offers : undefined,
    organizer: site.name
      ? { "@type": "Organization", name: site.name, url: `${origin}/${locale}` }
      : api.organizer,
  };

  return tidy(data) as JsonLd;
};

/**
 * Every text value trimmed, as CMS fields often carry a trailing space
 * ("Špitálska 61 "), and fields left empty dropped.
 */
const tidy = (value: unknown): unknown => {
  if (typeof value === "string") {
    return value.trim();
  }
  if (Array.isArray(value)) {
    return value.map(tidy);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .map(([key, field]) => [key, tidy(field)])
        .filter(([, field]) => field != null && field !== ""),
    );
  }
  return value;
};

/**
 * JSON for a <script> tag: `<` is escaped so text in the event can never
 * close the tag early.
 */
export const jsonLdScriptContent = (data: JsonLd): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");
