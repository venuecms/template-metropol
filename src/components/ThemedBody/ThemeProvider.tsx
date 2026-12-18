"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * next-themes' provider, with its inline script typed so React does not warn
 * about it.
 *
 * The script puts the site's theme class on <html> before first paint, and it
 * only ever runs from the server's HTML. When React renders the layout on the
 * client it creates the script again, which never runs, and React 19 warns
 * "Encountered a script tag while rendering React component" unless the script
 * is a data block. So the server writes it as JavaScript and the client as
 * JSON; next-themes marks the script suppressHydrationWarning, so the two
 * types do not count as a mismatch.
 */
export const ThemeProvider = (
  props: Omit<ComponentProps<typeof NextThemesProvider>, "scriptProps">,
) => (
  <NextThemesProvider
    {...props}
    scriptProps={{
      type:
        typeof window === "undefined" ? "text/javascript" : "application/json",
    }}
  />
);
