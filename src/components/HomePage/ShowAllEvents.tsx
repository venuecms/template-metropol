"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * The rest of the homepage's upcoming events, under the grid, behind a "Show
 * All Events" button: rendered with the page but hidden until it is pressed,
 * then shown in place and the button gone.
 *
 * Rendered up front rather than fetched on the press, so showing them is
 * instant and the page around them, its scattered text included, stays as it
 * is. Their images are lazy, so none load while they are hidden.
 *
 * Once shown, focus moves to the first of them, as the button it was on is
 * gone.
 */
export const ShowAllEvents = ({
  children,
  className,
}: {
  /** The events beyond the grid, laid out as the grid is. */
  children: ReactNode;
  /** The grid's classes, so the rest continue it. */
  className?: string;
}) => {
  const t = useTranslations("events");
  const [shown, setShown] = useState(false);
  const rest = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shown) rest.current?.querySelector("a")?.focus();
  }, [shown]);

  return (
    <>
      <div
        ref={rest}
        id="more-events"
        // A class, not the `hidden` attribute: the grid's `display: grid`
        // would outrank that. tailwind-merge (cn) lets `hidden` win.
        className={cn(className, !shown && "hidden")}
      >
        {children}
      </div>
      {shown ? null : (
        <button
          type="button"
          aria-controls="more-events"
          aria-expanded={false}
          onClick={() => setShown(true)}
          className="grain-panel self-start px-4 py-2 text-sm text-primary hover:brightness-110"
        >
          {t("show_all_events")}
        </button>
      )}
    </>
  );
};
