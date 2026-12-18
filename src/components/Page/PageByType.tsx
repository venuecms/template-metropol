import {
  type SearchParams,
  type Page as VenuePage,
  getLocalizedContent,
} from "@venuecms/sdk-next";
import { useLocale } from "next-intl";

import { PageListing } from "@/components/PageListing";
import { resolvePageListingLayout } from "@/components/utils/pageLayout";

import { Page } from ".";

/**
 * A CMS page drawn as its type says: a listing type in that listing's frame,
 * anything else as a content page. Shared by /p/<slug> and by the routes that
 * stand in for a root page of their own slug, such as /events.
 */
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
