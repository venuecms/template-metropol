import { describe, expect, it } from "vitest";

import { fillSpan } from "./index";

describe("fillSpan", () => {
  it.each([
    // Five across: the last fills its row.
    [1, 5, 5],
    [2, 5, 4],
    [3, 5, 3],
    [4, 5, 2],
    [5, 5, 1],
    // A sixth starts a row of its own, and fills it.
    [6, 5, 5],
    // Two across.
    [3, 2, 2],
    [4, 2, 1],
  ])("spans the last of %i in %i columns across %i", (count, columns, span) => {
    expect(fillSpan(count, columns)).toBe(span);
  });
});
