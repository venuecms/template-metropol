import { describe, expect, it } from "vitest";

import {
  DEFAULT_LISTING_OVERLAY_OPACITY,
  DEFAULT_OVERLAY_OPACITY,
  featuredOverlayOpacity,
  listingOverlayOpacity,
} from "./overlay";

describe("featuredOverlayOpacity", () => {
  it("is the schema default when unset", () => {
    expect(featuredOverlayOpacity({})).toBe(DEFAULT_OVERLAY_OPACITY);
    expect(DEFAULT_OVERLAY_OPACITY).toBe(65);
  });

  it.each([5, 15, 25, 35, 45, 55, 65, 75, 85])("keeps %i", (value) => {
    expect(featuredOverlayOpacity({ featuredOverlayOpacity: value })).toBe(
      value,
    );
  });

  it("reads a number saved as a string", () => {
    expect(featuredOverlayOpacity({ featuredOverlayOpacity: "65" })).toBe(65);
  });

  it.each(["5%", "15%", "25%", "35%", "45%", "55%", "65%", "75%", "85%"])(
    "reads the schema option %s",
    (value) => {
      expect(featuredOverlayOpacity({ featuredOverlayOpacity: value })).toBe(
        parseInt(value, 10),
      );
    },
  );

  it.each([
    [0, 5],
    [100, 85],
    [50, 55],
    [48, 45],
  ])("snaps %i to %i", (value, expected) => {
    expect(featuredOverlayOpacity({ featuredOverlayOpacity: value })).toBe(
      expected,
    );
  });

  it.each([null, "", "%", "dark", true])("ignores %j", (value) => {
    expect(featuredOverlayOpacity({ featuredOverlayOpacity: value })).toBe(
      DEFAULT_OVERLAY_OPACITY,
    );
  });
});

describe("listingOverlayOpacity", () => {
  it("is the schema default when unset", () => {
    expect(listingOverlayOpacity({})).toBe(DEFAULT_LISTING_OVERLAY_OPACITY);
    expect(DEFAULT_LISTING_OVERLAY_OPACITY).toBe(55);
  });

  it("reads the schema option", () => {
    expect(listingOverlayOpacity({ listingOverlayOpacity: "25%" })).toBe(25);
  });

  it("is independent of the featured setting", () => {
    expect(listingOverlayOpacity({ featuredOverlayOpacity: "85%" })).toBe(55);
    expect(featuredOverlayOpacity({ listingOverlayOpacity: "5%" })).toBe(65);
  });

  it("ignores a value that is not a percentage", () => {
    expect(listingOverlayOpacity({ listingOverlayOpacity: "dark" })).toBe(55);
  });
});
