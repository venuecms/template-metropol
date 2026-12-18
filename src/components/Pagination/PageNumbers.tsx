import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { PagerLink } from "./PagerLink";

/**
 * A listing's pages by number — `1 2 3 4` — with the current one underlined
 * and not a link. Nothing when there is only one page.
 *
 * Takes the SDK's `hrefs` (`hrefs[0]` is page 1) rather than building its own,
 * since only the SDK knows which search param the block pages by.
 */
export const PageNumbers = ({
  hrefs,
  current,
  label,
  className,
}: {
  hrefs: readonly string[];
  /** 1-based, as `pagination.pageNumber` is. */
  current: number;
  /** Names the nav, so it is tellable apart from the block's arrows. */
  label: string;
  className?: string;
}) => {
  const t = useTranslations("pagination");

  if (hrefs.length < 2) {
    return null;
  }

  return (
    <nav aria-label={label} className={cn("text-sm", className)}>
      <ol className="flex flex-wrap gap-2">
        {hrefs.map((href, index) => {
          const page = index + 1;

          return (
            <li key={href}>
              {page === current ? (
                <span
                  aria-current="page"
                  className="underline underline-offset-4"
                >
                  {page}
                </span>
              ) : (
                <PagerLink
                  href={href}
                  aria-label={t("page", { page })}
                  direction={page < current ? "back" : "forward"}
                  className="underline-offset-4 hover:underline"
                >
                  {page}
                </PagerLink>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
