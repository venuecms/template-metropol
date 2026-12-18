"use client";

import { ComponentProps } from "react";

import { Link } from "@/lib/i18n";

/**
 * A pager link: tags its navigation with the direction it pages in, which
 * `PageSwipe` turns into the records sliding out one side and in the other,
 * and puts the reader where the new page starts so the swipe is in view.
 *
 * The start is the nearest `[data-listing]` around the pager, so a listing block
 * part-way down an article lands on its own first record and not past the prose
 * above it. A pager with no such wrapper owns its page and goes to the top, as
 * does one inside `[data-listing-page]`, a page that is the listing.
 *
 * The jump is instant and made on click, before the new page arrives, so the
 * outgoing records are captured where the incoming ones will land. Next's own
 * scroll is off: it moves on commit, mid-swipe.
 */
export const PagerLink = ({
  direction,
  ...props
}: Omit<ComponentProps<typeof Link>, "scroll" | "transitionTypes"> & {
  direction: "forward" | "back";
}) => (
  <Link
    {...props}
    scroll={false}
    transitionTypes={[`page-${direction}`]}
    onClick={(event) => {
      props.onClick?.(event);
      const listing = event.currentTarget.closest("[data-listing-page]")
        ? null
        : event.currentTarget.closest("[data-listing]");
      if (listing) {
        listing.scrollIntoView({ block: "start" });
      } else {
        window.scrollTo({ top: 0 });
      }
    }}
  />
);
