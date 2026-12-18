import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { PagerLink } from "./PagerLink";

/**
 * The prev/next control itself: two arrows and nothing else.
 *
 * Takes the hrefs already built rather than a page number and a base URL,
 * because its two callers know different things. A listing page knows the route
 * it is on and counts from there; a listing block inside content does not know
 * its own URL at all — the SDK hands it hrefs that preserve the rest of the
 * query string, since a second listing on the same page keeps its own page in
 * a param of its own.
 *
 * A null href is the disabled direction, so "there is no previous page" has one
 * spelling rather than a boolean that can disagree with the href beside it.
 */
export const PaginationLinks = ({
  prevHref,
  nextHref,
  label,
  className,
}: {
  prevHref: string | null;
  nextHref: string | null;
  /**
   * The nav landmark's accessible name.
   *
   * Optional rather than fixed because a page can now carry several pagers —
   * one per listing block in the content — and landmarks that all announce
   * "Pagination" leave a screen-reader user no way to tell which listing each
   * one moves. Omitted, it falls back to the generic translated label.
   */
  label?: string;
  className?: string;
}) => {
  const t = useTranslations("pagination");

  const renderLink = (
    href: string | null,
    children: ReactNode,
    linkLabel: string,
    direction: "forward" | "back",
  ) => {
    // The arrows are icons with no text, so without a name on the link itself
    // there is nothing for a screen reader to announce but the URL.
    if (!href) {
      return (
        <span
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none opacity-50"
        >
          {children}
        </span>
      );
    }

    return (
      <PagerLink href={href} aria-label={linkLabel} direction={direction}>
        {children}
      </PagerLink>
    );
  };

  return (
    <nav
      aria-label={label ?? t("pagination")}
      className={cn("mt-8 flex items-center justify-between gap-4", className)}
    >
      {renderLink(
        prevHref,
        <ArrowLeft className="size-6" />,
        t("previous_page"),
        "back",
      )}
      {renderLink(
        nextHref,
        <ArrowRight className="size-6" />,
        t("next_page"),
        "forward",
      )}
    </nav>
  );
};

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  baseUrl: string;
  className?: string;
}

export const Pagination = ({
  currentPage,
  totalPages,
  baseUrl,
  className,
}: PaginationProps) => {
  if (totalPages < 1) {
    return null; // Don't render pagination if there's only one page or less
  }

  const pageHref = (page: number) => `${baseUrl}?page=${page}`;

  return (
    <PaginationLinks
      prevHref={currentPage <= 0 ? null : pageHref(currentPage - 1)}
      nextHref={currentPage >= totalPages ? null : pageHref(currentPage + 1)}
      className={className}
    />
  );
};
