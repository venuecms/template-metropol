import type { LocalizedContent, Site } from "@venuecms/sdk-next";
import { describe, expect, it, vi } from "vitest";

import { getLocalizedMetadata, getSiteDescription } from "./index";

vi.mock("@/components/utils", () => ({
  getPublicImage: () => undefined,
  setupSSR: async () => {},
}));

const lc = (locale: string, fields: Partial<LocalizedContent>) =>
  ({ locale, ...fields }) as LocalizedContent;

const siteWith = (fields: Partial<Site>) =>
  ({ id: "s", name: "Venue", description: "", ...fields }) as Site;

const settingsSite = siteWith({
  description: "Site-level text",
  webSites: [
    {
      localizedContent: [
        lc("en", { content: "**English** settings text" }),
        lc("sk", { content: "Slovenský text" }),
      ],
    },
  ] as Site["webSites"],
});

describe("getSiteDescription", () => {
  it("reads the Site Settings text in the requested locale, as plain text", () => {
    expect(getSiteDescription(settingsSite, "en")).toBe(
      "English settings text",
    );
    expect(getSiteDescription(settingsSite, "sk")).toBe("Slovenský text");
  });

  it("falls back to the site-level description when the website has no text", () => {
    expect(
      getSiteDescription(siteWith({ description: "Site-level text" }), "en"),
    ).toBe("Site-level text");
  });

  it("is undefined when both are empty", () => {
    expect(getSiteDescription(siteWith({}), "en")).toBeUndefined();
  });
});

describe("getLocalizedMetadata", () => {
  it("keeps an item's own description", () => {
    const metadata = getLocalizedMetadata({
      locale: "en",
      site: settingsSite,
      item: { localizedContent: [lc("en", { content: "Event text" })] },
    });
    expect(metadata.description).toBe("Event text");
    expect(metadata.openGraph.description).toBe("Event text");
  });

  it("uses the site description when the item has no text", () => {
    const metadata = getLocalizedMetadata({
      locale: "en",
      site: settingsSite,
      item: { localizedContent: [lc("en", { title: "Events" })] },
    });
    expect(metadata.description).toBe("English settings text");
    expect(metadata.openGraph.description).toBe("English settings text");
  });

  it("treats a body of only blank lines as no text", () => {
    const metadata = getLocalizedMetadata({
      locale: "en",
      site: settingsSite,
      item: { localizedContent: [lc("en", { content: "\n\n" })] },
    });
    expect(metadata.description).toBe("English settings text");
  });

  it("uses the site description and name when there is no item", () => {
    const metadata = getLocalizedMetadata({ locale: "sk", site: settingsSite });
    expect(metadata.title).toBe("Venue");
    expect(metadata.description).toBe("Slovenský text");
  });

  it("titles an item without a title, or no item, with the fallback title", () => {
    expect(
      getLocalizedMetadata({
        locale: "en",
        site: settingsSite,
        fallbackTitle: "Events",
      }).title,
    ).toBe("Venue - Events");
    expect(
      getLocalizedMetadata({
        locale: "en",
        site: settingsSite,
        item: { localizedContent: [lc("en", { title: "Afterwork" })] },
        fallbackTitle: "Events",
      }).title,
    ).toBe("Venue - Afterwork");
  });
});
