import { describe, expect, it } from "vitest";

import { seeAllEventsHrefOf } from "./seeAllEvents";

describe("seeAllEventsHrefOf", () => {
  it.each([
    ["program", "/p/program"],
    ["/program", "/p/program"],
    ["program/", "/p/program"],
    ["events", "/events"],
    [" /events/archive/ ", "/events/archive"],
    ["https://example.com/program", "https://example.com/program"],
  ])("links %j to %s", (setting, href) => {
    expect(seeAllEventsHrefOf({ seeAllEventsSlug: setting })).toBe(href);
  });

  it.each([[undefined], [""], ["  "], ["/"], [3]])(
    "links %j to the live page",
    (setting) => {
      expect(seeAllEventsHrefOf({ seeAllEventsSlug: setting })).toBe("/p/live");
    },
  );
});
