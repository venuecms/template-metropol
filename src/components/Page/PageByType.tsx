import {
  type SearchParams,
  type Page as VenuePage,
  getLocalizedContent,
} from "@venuecms/sdk-next";
import { useLocale } from "next-intl";

import { PageListing } from "@/components/PageListing";
import { hasRenderableContent } from "@/components/utils/pageContent";
import { resolvePageListingLayout } from "@/components/utils/pageLayout";

import { Page } from ".";

/**
 * A CMS page drawn as its type says: a listing type in that listing's frame,
 * anything else as a content page. Shared by /p/<slug> and by the routes that
 * stand in for a root page of their own slug, such as /events.
 */
/**
 * Whether a root page should be drawn at its section's own route — /events,
 * /archive, /shop — in place of the template's built-in list there.
 *
 * Only if the page has a body to draw. A section's page is often created just to
 * title it and hold sub-pages, with nothing in the body, and drawing that by its
 * type would put a blank page where the list used to be.
 */
export const drawsByType = (
  page: VenuePage | null | undefined,
  locale: string,
): page is VenuePage =>
  !!page &&
  hasRenderableContent(
    getLocalizedContent(page.localizedContent, locale).content,
  );

export const PageByType = ({
  page,
  searchParams,
}: {
  page: VenuePage;
  searchParams: SearchParams;
}) => {
  const locale = useLocale();
  const listingLayout = resolvePageListingLayout(page.type);

  if (listingLayout) {
    const { content } = getLocalizedContent(page.localizedContent, locale);

    return (
      <PageListing
        layout={listingLayout}
        title={content.title ?? undefined}
        content={content}
        searchParams={searchParams}
      />
    );
  }

  return <Page page={page} searchParams={searchParams} />;
};
