import { describe, expect, it } from "vitest";

import { logoDisplayOf } from ".";

describe("logoDisplayOf", () => {
  it.each([
    ["Logo", "logo"],
    ["Text Only", "text"],
    ["Both", "both"],
  ] as const)("reads %s as %s", (setting, display) => {
    expect(logoDisplayOf({ logoDisplay: setting })).toBe(display);
  });

  it.each([[undefined], [""], ["both"], [3]])(
    "shows the logo for %s",
    (setting) => {
      expect(logoDisplayOf({ logoDisplay: setting })).toBe("logo");
    },
  );
});
