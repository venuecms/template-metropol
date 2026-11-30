import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A date or title box's slight tilt, as Tailwind's rotation (`--angle`
 * through `rotate-[…]` in BOX) rather than an inline `transform`.
 */
export const tilt = (angle: number) =>
  ({ "--angle": `${angle}deg` }) as CSSProperties;

/** A date or title box: tilted (`tilt`), its text growing when hovered. */
export const BOX = "group/box rotate-[var(--angle,0deg)]";

/**
 * A date or title box's text, which grows to 101% (100.5% on a featured
 * event) over a second while the box is hovered; the box itself, its
 * background and tilt stay as they are.
 *
 * An inline block, so it can scale. A line-through on the box wouldn't reach
 * into one, so a cancelled event's title strikes it here (`struck`).
 */
export const GrowingText = ({
  children,
  featured = false,
  struck = false,
  truncate = false,
}: {
  children: ReactNode;
  /** A featured event's, which grows less, to 100.5%: its text is larger. */
  featured?: boolean;
  struck?: boolean;
  /**
   * Cut short with an ellipsis at its box's width. Here rather than on the
   * box, as an ellipsis doesn't reach into an inline block.
   */
  truncate?: boolean;
}) => (
  <span
    className={cn(
      "inline-block transition-transform duration-1000",
      truncate && "max-w-full truncate align-top",
      featured
        ? "group-hover/box:scale-[1.005]"
        : "group-hover/box:scale-[1.01]",
      struck && "line-through",
    )}
  >
    {children}
  </span>
);
