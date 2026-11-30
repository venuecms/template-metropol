import { describe, expect, it } from "vitest";

import { breakLines, join, tokenize } from "./lines";

// Every character 1 wide, a space too.
const lines = (title: string, room: number) => {
  const tokens = tokenize(title);

  return breakLines(
    tokens,
    tokens.map((token) => token.text.length),
    1,
    room,
  ).map(join);
};

describe("breakLines", () => {
  it("keeps a title that fits on one line", () => {
    expect(lines("Microcosm/Macrocosm: Sensing", 40)).toEqual([
      "Microcosm/Macrocosm: Sensing",
    ]);
  });

  it("breaks after a colon rather than at the last space that fits", () => {
    expect(lines("Microcosm: Sensing beyond the human", 25)).toEqual([
      "Microcosm:",
      "Sensing beyond the human",
    ]);
  });

  it("breaks after a slash, inside a word", () => {
    expect(lines("Microcosm/Macrocosm", 12)).toEqual([
      "Microcosm/",
      "Macrocosm",
    ]);
  });

  it.each(["—", "–", "-"])("breaks after a spaced %s", (dash) => {
    expect(lines(`Kindred Spirits ${dash} An Evening With`, 22)).toEqual([
      `Kindred Spirits ${dash}`,
      "An Evening With",
    ]);
  });

  it("breaks at the last preferred break, then at spaces", () => {
    expect(lines("a: b: c d e f g h", 9)).toEqual(["a: b:", "c d e f g", "h"]);
  });

  it("breaks at a space where there is no preferred break", () => {
    expect(lines("Sensing beyond the human present", 14)).toEqual([
      "Sensing beyond",
      "the human",
      "present",
    ]);
  });

  it("gives a word too long for a line a line of its own", () => {
    expect(lines("a Supercalifragilistic b", 5)).toEqual([
      "a",
      "Supercalifragilistic",
      "b",
    ]);
  });
});
