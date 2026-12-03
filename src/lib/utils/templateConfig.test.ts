import type { Site } from "@venuecms/sdk-next";
import { describe, expect, it } from "vitest";

import { templateConfigOf } from "./templateConfig";

const siteWith = (config: unknown) =>
  ({ settings: { publicSite: { template: { config } } } }) as unknown as Site;

describe("templateConfigOf", () => {
  it("is empty for a site with no config", () => {
    expect(templateConfigOf(null)).toEqual({});
    expect(templateConfigOf(siteWith(undefined))).toEqual({});
  });

  it("lifts grouped settings to the top level", () => {
    expect(
      templateConfigOf(
        siteWith({ themeId: "default", options: { showSearch: true } }),
      ),
    ).toMatchObject({ themeId: "default", showSearch: true });
  });

  it("lifts the typography group too", () => {
    expect(
      templateConfigOf(
        siteWith({ typography: { fontName: "Cardo", baseSize: "Large" } }),
      ),
    ).toMatchObject({ fontName: "Cardo", baseSize: "Large" });
  });

  // `typography` was flattened to the top level; a site saved before then
  // still has the group, and the form leaves it in place when it saves.
  it("prefers a top-level typography setting over the retired group", () => {
    expect(
      templateConfigOf(
        siteWith({
          headingCase: "UPPERCASE",
          typography: { headingCase: "As typed", fontName: "Cardo" },
        }),
      ),
    ).toMatchObject({ headingCase: "UPPERCASE", fontName: "Cardo" });
  });

  it("lifts the colors group too", () => {
    expect(
      templateConfigOf(siteWith({ colors: { colorPrimary: "#ff0000" } })),
    ).toMatchObject({ colorPrimary: "#ff0000" });
  });

  it("lifts the featured events group too", () => {
    expect(
      templateConfigOf(
        siteWith({ featuredEvents: { featuredOverlayOpacity: 25 } }),
      ),
    ).toMatchObject({ featuredOverlayOpacity: 25 });
  });

  it("lifts the logo & icons group too", () => {
    expect(
      templateConfigOf(
        siteWith({
          logoIcons: { logoScale: 2.25, iconStyle: "Dot Filled" },
          logoScale: 1,
        }),
      ),
    ).toMatchObject({ logoScale: 2.25, iconStyle: "Dot Filled" });
  });

  it("lifts the related items group too", () => {
    expect(
      templateConfigOf(siteWith({ relatedItems: { relatedArtistsCount: 15 } })),
    ).toMatchObject({ relatedArtistsCount: 15 });
  });

  // Saved before the setting moved into the group.
  it("keeps a setting still saved at the top level", () => {
    expect(templateConfigOf(siteWith({ showSearch: true }))).toMatchObject({
      showSearch: true,
    });
  });

  it("prefers the grouped value when both are saved", () => {
    expect(
      templateConfigOf(
        siteWith({ imageDuotone: true, options: { imageDuotone: false } }),
      ),
    ).toMatchObject({ imageDuotone: false });
  });

  it("ignores a group that isn't an object", () => {
    expect(
      templateConfigOf(siteWith({ showSearch: true, options: "x" })),
    ).toMatchObject({ showSearch: true });
  });
});
