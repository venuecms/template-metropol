import { describe, expect, it } from "vitest";

import { DEFAULT_OVERLAY_OPACITY, featuredOverlayOpacity } from "./overlay";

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

  it.each([null, "", "dark", true])("ignores %j", (value) => {
    expect(featuredOverlayOpacity({ featuredOverlayOpacity: value })).toBe(
      DEFAULT_OVERLAY_OPACITY,
    );
  });
});
