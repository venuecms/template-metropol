/**
 * Where a featured event's date and title sit over its picture, on the sites
 * that scatter them (see BOXED_TEXT_SITES in ./index.tsx).
 *
 * Drawn from a seed: the event's id joined to one random number per request
 * (see FeaturedEventsContent), so each page load places every event afresh
 * and events on the same page differ from each other.
 */
export type Scatter = {
  /** Across the card, 0 (left edge) to 100 (right edge), in percent. */
  x: number;
  /** Down the card, 0 (top edge) to 100 (bottom edge), in percent. */
  y: number;
  /**
   * How far the title starts right of the date's left edge, in rem; at most
   * a quarter of the screen's width where that is less (ScatteredText).
   */
  titleIndent: number;
  /**
   * Space from the date's bottom to the title's top, in rem. Negative where
   * the two overlap, by at most half a rem: the boxes' vertical padding, so
   * the overlap never reaches either one's text.
   */
  titleGap: number;
  /** The date's tilt, in degrees; positive turns it clockwise. */
  dateAngle: number;
  /** The title's tilt, in degrees, drawn apart from the date's. */
  titleAngle: number;
  /**
   * On a card in the upcoming grid (CardText), where in its range the
   * location's nudge in from the right edge falls, 0–100 in percent, as `x`
   * and `y` place the date's and title's from the left.
   */
  locationX: number;
  /** The location's tilt on a card, in degrees. */
  locationAngle: number;
  /**
   * On a card, the tilts of its title's second and later lines, in degrees,
   * each its own (the first takes `titleAngle`). A title with more lines
   * than these starts over from the first of them.
   */
  titleLineAngles: number[];
};

/** How many tilts a card's title lines after its first draw from. */
export const TITLE_LINE_ANGLES = 7;

export const TITLE_INDENT = { min: 1, max: 4 };
export const TITLE_GAP = { min: -0.5, max: 0.5 };
/** Slight, so a tilted box stays close to where it was placed. */
export const ANGLE = { min: -0.5, max: 0.5 };

// FNV-1a: a 32-bit hash of the id, to seed the generator.
const hash = (value: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

// mulberry32: a small seeded generator returning numbers in [0, 1).
const generator = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const between = (random: () => number, { min, max }: typeof TITLE_GAP) =>
  min + random() * (max - min);

export const scatterFor = (seed: string): Scatter => {
  const random = generator(hash(seed));

  return {
    x: random() * 100,
    y: random() * 100,
    titleIndent: between(random, TITLE_INDENT),
    titleGap: between(random, TITLE_GAP),
    dateAngle: between(random, ANGLE),
    titleAngle: between(random, ANGLE),
    locationX: random() * 100,
    locationAngle: between(random, ANGLE),
    titleLineAngles: Array.from({ length: TITLE_LINE_ANGLES }, () =>
      between(random, ANGLE),
    ),
  };
};
