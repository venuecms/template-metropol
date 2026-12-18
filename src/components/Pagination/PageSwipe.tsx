import { ReactNode, ViewTransition } from "react";

const swipe = {
  "page-forward": "page-forward",
  "page-back": "page-back",
  default: "none",
};

/**
 * One page of a listing's records, which swipes aside for the next: paging
 * forward, it leaves to the left as the new page comes in from the right, and
 * paging back the other way. The styles are in globals.css.
 *
 * Give it `key={page}`. A new key is what makes the old page exit and the new
 * one enter, rather than one set of records updating in place. Any other
 * navigation is left alone.
 *
 * Wrap the records in one element: each top-level element animates as a piece
 * of its own, and bare text does not animate at all.
 */
export const PageSwipe = ({ children }: { children: ReactNode }) => (
  <ViewTransition enter={swipe} exit={swipe} default="none">
    {children}
  </ViewTransition>
);
