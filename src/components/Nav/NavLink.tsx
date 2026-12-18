"use client";

import type { ComponentProps } from "react";

import { Link, usePathname } from "@/lib/i18n";

/**
 * A nav link that tells screen readers when it is the page being read, with
 * aria-current="page". Compared against the path without its locale prefix,
 * which is how nav hrefs are written; an external address never matches.
 */
export const NavLink = (props: ComponentProps<typeof Link>) => {
  const pathname = usePathname();
  const isCurrent = typeof props.href === "string" && props.href === pathname;

  return <Link aria-current={isCurrent ? "page" : undefined} {...props} />;
};
