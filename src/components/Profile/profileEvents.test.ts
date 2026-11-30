import { describe, expect, it } from "vitest";

import { hasMore } from "./profileEvents";

describe("hasMore", () => {
  it("goes by the total where the API gives one", () => {
    expect(hasMore(129, 0, 60)).toBe(true);
    expect(hasMore(129, 1, 60)).toBe(true);
    expect(hasMore(129, 2, 9)).toBe(false);
    expect(hasMore(120, 1, 60)).toBe(false);
    expect(hasMore(60, 0, 60)).toBe(false);
  });

  it("goes by a full page where it doesn't", () => {
    expect(hasMore(undefined, 0, 60)).toBe(true);
    expect(hasMore(undefined, 0, 59)).toBe(false);
  });
});
