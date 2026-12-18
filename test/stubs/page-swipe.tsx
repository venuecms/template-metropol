/**
 * `PageSwipe` is React's `<ViewTransition>`, which Next's own bundled React has
 * and the React these tests run on does not: rendered here it is undefined, and
 * the whole listing bails out to client rendering. The swipe is a browser
 * animation that server-rendered markup cannot show anyway, so the records are
 * passed straight through.
 */
import type { ReactNode } from "react";

export const PageSwipe = ({ children }: { children: ReactNode }) => (
  <>{children}</>
);
