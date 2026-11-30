"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { GrowingText, tilt } from "./GrowingText";
import { breakLines, join, tokenize } from "./lines";

/**
 * A line's text, as wide in the hidden copy as in its box: the box's side
 * padding, the `sm` size, and a word too long for a line broken anywhere.
 */
const TEXT = "px-4 text-sm [overflow-wrap:anywhere]";
const ROTATE = "rotate-[var(--angle,0deg)]";

/**
 * A card's title, wrapped to its column's width and set line by line, each
 * line its own box on the theme's background with its own slight tilt
 * (`angles`, a line past the last starting over from the first).
 *
 * A line breaks after a slash, dash, hyphen or colon where it can, rather
 * than at the last space that fits (breakLines). Where depends on the
 * column's width and the site's font, so the lines are found in the browser:
 * each piece of the title is measured in a hidden, unwrapped copy, and the
 * pieces shared out into lines as wide as the copy's room. Again on resize
 * and once web fonts have loaded. Until then, as in the
 * server render, the title is one box, wrapping, at the first line's tilt.
 *
 * Hovering any of its lines grows all of their text together.
 */
export const WrappedTitle = ({
  title,
  angles,
  indent,
  struck = false,
}: {
  title: string;
  /** Each line's tilt in degrees, the first line's first. */
  angles: number[];
  /** How far the lines start right of the column's left edge, a CSS length. */
  indent: string;
  struck?: boolean;
}) => {
  const tokens = useMemo(() => tokenize(title), [title]);
  const measure = useRef<HTMLParagraphElement>(null);
  const [lines, setLines] = useState<string[] | null>(null);

  useLayoutEffect(() => {
    const copy = measure.current;
    if (!copy) return;

    const split = () => {
      // Hidden (behind "Show All Events"): nothing to measure until shown,
      // when the copy's resize calls this again.
      if (!copy.clientWidth) return;
      const [space, ...pieces] = [...copy.children].map(
        (piece) => piece.getBoundingClientRect().width,
      );
      const padding =
        parseFloat(getComputedStyle(copy).paddingLeft) +
        parseFloat(getComputedStyle(copy).paddingRight);
      // A hair of slack, as pieces measured apart lose their kerning.
      const room = copy.clientWidth - padding - 0.5;
      const next = breakLines(tokens, pieces, space, room).map(join);
      setLines((current) =>
        current?.join("\n") === next.join("\n") ? current : next,
      );
    };

    split();
    const resize = new ResizeObserver(split);
    resize.observe(copy);
    let active = true;
    document.fonts?.ready.then(() => active && split());

    return () => {
      active = false;
      resize.disconnect();
    };
  }, [tokens]);

  const line = (text: string, index: number) => (
    <span
      key={index}
      // Each line after the first overlapping the one above by 0.5rem, a
      // box's padding, so their text is 0.5rem apart rather than the 1rem
      // of both boxes' padding.
      className={cn(
        "grain-panel max-w-full py-2",
        index > 0 && "-mt-2",
        TEXT,
        ROTATE,
      )}
      style={tilt(angles[index % angles.length])}
    >
      <GrowingText struck={struck}>{text}</GrowingText>
      {/* Between lines, so the heading still reads as one title. */}{" "}
    </span>
  );

  return (
    <>
      <p
        ref={measure}
        aria-hidden
        // Unwrapped, so each piece measures its own width; spaces kept, so
        // the first, a space, does too.
        className={cn(
          "pointer-events-none invisible absolute right-0 top-0 whitespace-pre",
          TEXT,
        )}
        style={{ left: indent }}
      >
        <span> </span>
        {tokens.map((token, index) => (
          <span key={index}>{token.text}</span>
        ))}
      </p>
      <h2
        className="group/box flex flex-col items-start"
        style={{ marginLeft: indent }}
      >
        {lines ? lines.map(line) : line(title, 0)}
      </h2>
    </>
  );
};
