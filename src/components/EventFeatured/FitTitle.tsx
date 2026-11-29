"use client";

import {
  type CSSProperties,
  type ReactNode,
  useLayoutEffect,
  useRef,
} from "react";

/**
 * A featured event's scattered title, kept to one line: a long title is set
 * smaller until it fits, a short one keeps its full size.
 *
 * The full size is `--title-size`, set by the caller's classes. The server
 * render estimates the fit from the title's length (`style.fontSize`), so the
 * first paint is close; once rendered, the title measures itself in the
 * site's font and takes the exact size, again on resize and once web fonts
 * have loaded.
 *
 * The room it has is its column's width less its indent, at most its own
 * max-width, less its padding. A no-wrap title is as wide as its text, so the
 * column (its parent) is what says how much room there is.
 */
export const FitTitle = ({
  className,
  style,
  children,
}: {
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const title = ref.current;
    const column = title?.parentElement;
    if (!title || !column) return;

    const fit = () => {
      // Measured at full size, with the column as wide as that makes it.
      title.style.fontSize = "var(--title-size)";
      const computed = getComputedStyle(title);
      const fullSize = parseFloat(computed.fontSize);
      const padding =
        parseFloat(computed.paddingLeft) + parseFloat(computed.paddingRight);
      const maxWidth = parseFloat(computed.maxWidth) || Infinity;
      const room =
        Math.min(
          column.clientWidth - parseFloat(computed.marginLeft),
          maxWidth,
        ) - padding;

      const text = document.createRange();
      text.selectNodeContents(title);
      // The line's width. Its tilt, at most half a degree, widens the box
      // measured here by a negligible amount, on the side of fitting.
      const width = text.getBoundingClientRect().width;

      // A hair under the exact fit, so rounding never tips it into overflow.
      title.style.fontSize =
        width > room
          ? `${(fullSize * room * 0.99) / width}px`
          : `${fullSize}px`;
    };

    fit();
    const resize = new ResizeObserver(fit);
    // The scattered area, whose width sets the column's.
    if (column.parentElement) resize.observe(column.parentElement);
    let active = true;
    document.fonts?.ready.then(() => active && fit());

    return () => {
      active = false;
      resize.disconnect();
    };
  }, [children]);

  return (
    <h2 ref={ref} className={className} style={style}>
      {children}
    </h2>
  );
};
