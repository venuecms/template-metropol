/**
 * Breaking a card's title into lines (WrappedTitle): where it is too long for
 * one line, preferably after a slash, dash, hyphen or colon, otherwise at a
 * space.
 */

/** Characters a title breaks after where it can. The en dash too, as titles
 * often use it where an em dash is meant. */
const BREAK_AFTER = /([/—–\-:])/;

/** A piece of a title between two places it may break. */
export type Token = {
  text: string;
  /** Followed by a space, rather than running on into the next. */
  space: boolean;
  /** Ends in a character the title breaks after where it can. */
  preferred: boolean;
};

/** A title's pieces: its words, each split after any of BREAK_AFTER. */
export const tokenize = (title: string): Token[] =>
  title
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => {
      // "a/b:" → ["a/", "b:"]: each break character kept on the piece before.
      const pieces = word
        .split(BREAK_AFTER)
        .reduce<string[]>(
          (all, part, index) =>
            index % 2
              ? [...all.slice(0, -1), all.at(-1) + part]
              : [...all, part],
          [],
        )
        .filter(Boolean);

      return pieces.map((text, index) => ({
        text,
        space: index === pieces.length - 1,
        preferred: BREAK_AFTER.test(text.at(-1) ?? ""),
      }));
    });

/** Tokens set as text, spaced as they were in the title. */
export const join = (tokens: Token[]) =>
  tokens
    .map((token, index) =>
      token.space && index < tokens.length - 1 ? `${token.text} ` : token.text,
    )
    .join("");

/**
 * The title's tokens in lines no wider than `room`, given each token's width
 * and a space's. A line takes tokens while they fit; at the first that
 * doesn't, it ends after its last preferred break, if it has one, or else
 * where it got to. A token wider than a line on its own gets a line to
 * itself.
 */
export const breakLines = (
  tokens: Token[],
  widths: number[],
  spaceWidth: number,
  room: number,
): Token[][] => {
  const lines: Token[][] = [];
  let start = 0;

  while (start < tokens.length) {
    let end = start + 1;
    let width = widths[start];
    let preferred = tokens[start].preferred ? end : -1;
    while (end < tokens.length) {
      const next =
        width + (tokens[end - 1].space ? spaceWidth : 0) + widths[end];
      if (next > room) break;
      width = next;
      end++;
      if (tokens[end - 1].preferred) preferred = end;
    }
    // Ended early, with a preferred break to end on instead.
    if (end < tokens.length && preferred > start) end = preferred;

    lines.push(tokens.slice(start, end));
    start = end;
  }

  return lines;
};
