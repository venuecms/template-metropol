import { describe, expect, it } from "vitest";

import {
  ANGLE,
  TITLE_GAP,
  TITLE_INDENT,
  TITLE_LINE_ANGLES,
  scatterFor,
} from "./scatter";

const ids = Array.from({ length: 500 }, (_, i) => `event-${i}`);

describe("scatterFor", () => {
  it("gives an event the same placement every time", () => {
    expect(scatterFor("event-id")).toEqual(scatterFor("event-id"));
  });

  it("places different events differently", () => {
    const placements = new Set(ids.map((id) => JSON.stringify(scatterFor(id))));

    expect(placements.size).toBe(ids.length);
  });

  it("keeps the pair within its area", () => {
    for (const id of ids) {
      const { x, y } = scatterFor(id);

      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(100);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(100);
    }
  });

  it("starts the title right of the date", () => {
    for (const id of ids) {
      const { titleIndent } = scatterFor(id);

      expect(titleIndent).toBeGreaterThanOrEqual(TITLE_INDENT.min);
      expect(titleIndent).toBeGreaterThan(0);
      expect(titleIndent).toBeLessThan(TITLE_INDENT.max);
    }
  });

  it("overlaps the date and title by no more than half a rem", () => {
    for (const id of ids) {
      const { titleGap } = scatterFor(id);

      expect(titleGap).toBeGreaterThanOrEqual(-0.5);
      expect(titleGap).toBeLessThan(TITLE_GAP.max);
    }
  });

  it("tilts the date and title slightly, each its own way", () => {
    let differ = 0;
    for (const id of ids) {
      const { dateAngle, titleAngle } = scatterFor(id);

      for (const angle of [dateAngle, titleAngle]) {
        expect(angle).toBeGreaterThanOrEqual(ANGLE.min);
        expect(angle).toBeLessThan(ANGLE.max);
        expect(Math.abs(angle)).toBeLessThanOrEqual(0.5);
      }
      if (dateAngle !== titleAngle) differ++;
    }

    expect(differ).toBe(ids.length);
  });

  it("tilts each of a card's title lines slightly, each its own way", () => {
    for (const id of ids) {
      const { titleAngle, titleLineAngles } = scatterFor(id);
      const angles = [titleAngle, ...titleLineAngles];

      expect(titleLineAngles).toHaveLength(TITLE_LINE_ANGLES);
      for (const angle of angles) {
        expect(angle).toBeGreaterThanOrEqual(ANGLE.min);
        expect(angle).toBeLessThan(ANGLE.max);
      }
      expect(new Set(angles).size).toBe(angles.length);
    }
  });
});
