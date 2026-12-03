import { describe, expect, it } from "vitest";

import { buildImageFallbackCss } from "./imageFallback";

describe("buildImageFallbackCss", () => {
  it.each([[undefined], ["sample"], ["metropol"]])(
    "adds nothing for %o",
    (siteKey) => {
      expect(buildImageFallbackCss(siteKey)).toBeNull();
    },
  );

  it("sets Metropol's logo as its fallback", () => {
    const css = buildImageFallbackCss("metropol-bratislava");

    expect(css).toContain('url("/favicons/metropol-bratislava.svg")');
    expect(css).toContain("rgb(11, 97, 217)");
    // Pulses while an image loads, but not in place of a missing one.
    expect(css).toMatch(
      /:not\(\[data-missing-image\]\) \.venue-fallback \{\s*animation:[^}]*venue-fallback-pulse/,
    );
    // Held back, so a quick load doesn't blink it.
    expect(css).toMatch(/venue-fallback-appear 300ms ease-out 400ms backwards/);
  });
});
