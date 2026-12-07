import { describe, expect, it } from "vitest";

import { switchableLocales } from "./index";

describe("switchableLocales", () => {
  it("lists the site's languages in the reverse of the template's order", () => {
    expect(switchableLocales(["en", "sk"])).toEqual(["sk", "en"]);
    expect(switchableLocales(["sk", "de", "en"])).toEqual(["sk", "de", "en"]);
  });

  it("drops languages the template has no dictionary for", () => {
    expect(switchableLocales(["en", "sk", "hu"])).toEqual(["sk", "en"]);
  });

  it("offers nothing when the site lists no languages", () => {
    expect(switchableLocales(undefined)).toEqual([]);
    expect(switchableLocales([])).toEqual([]);
  });
});
