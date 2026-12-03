import type { Site, Event as VenueEvent } from "@venuecms/sdk-next";
import { NextIntlClientProvider } from "next-intl";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it } from "vitest";

import messages from "@/lib/i18n/dictionaries/en.json";

import { ListEvent } from "./index";

const siteId = "site-id";

const site = (config: Record<string, unknown> = {}): Site =>
  ({
    id: siteId,
    timeZone: "Europe/Bratislava",
    settings: { publicSite: { template: { config } } },
  }) as unknown as Site;

const event = {
  id: "event-id",
  siteId,
  slug: "a-gig",
  startDate: "2026-11-28T20:00:00+01:00",
  endDate: "2026-11-28T20:00:00+01:00",
  hasTime: true,
  publishState: "PUBLISHED",
  image: null,
  artists: [],
  localizedContent: [{ siteId, locale: "en", title: "A Gig" }],
} as unknown as VenueEvent;

const render = async (onSite: Site, withImage = true) => {
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ListEvent event={event} site={onSite} withImage={withImage} />
    </NextIntlClientProvider>,
  );
  await stream.allReady;

  return new Response(stream).text();
};

describe("ListEvent overlay", () => {
  it("darkens the image at 55% by default", async () => {
    const html = await render(site());
    expect(html).toContain("bg-black");
    expect(html).toContain("--overlay-opacity:0.55");
  });

  it("takes the saved opacity", async () => {
    const html = await render(
      site({ options: { listingOverlayOpacity: "25%" } }),
    );
    expect(html).toContain("--overlay-opacity:0.25");
  });

  it("is absent without an image", async () => {
    expect(await render(site(), false)).not.toContain("bg-black");
  });
});
