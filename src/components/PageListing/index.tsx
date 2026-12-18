import type { LocalizedContent, SearchParams } from "@venuecms/sdk-next";
import { VenueContent } from "@venuecms/sdk-next";
import type { ReactNode } from "react";

import {
  ColumnLeft,
  ColumnRight,
  FullWidthLayout,
  TwoColumnLayout,
} from "@/components/layout";

import {
  contentComponents,
  contentHandlers,
  eventListPageComponents,
  pageBodyStyles,
} from "../ListingBlock";
import { NewsView } from "../News";
import { hasRenderableContent } from "../utils/pageContent";
import type { PageListingLayout } from "../utils/pageLayout";

/**
 * A page whose type names a listing.
 *
 * The type picks the frame and nothing else: the records come from a listing
 * block the author placed in the body, which is where the limit, the ordering
 * and whether it pages at all are already decided. That is why this draws no
 * records of its own — a layout that fetched as well would put a second,
 * unasked-for listing on the page.
 */
export const PageListing = ({
  layout,
  title,
  content,
  searchParams,
}: {
  layout: PageListingLayout;
  /** Heads the listing the way its own route does; the shop route has none. */
  title?: string;
  /** The page's own body, which holds the block drawing the records. */
  content?: LocalizedContent;
  /** The body's listing blocks page themselves off these. */
  searchParams: SearchParams;
}) => {
  // Sub-pages keep to their own routes rather than stacking under the page:
  // each is reached from the nav, not by scrolling past this one.

  // This view draws the latest article's body; a second would compete with it.
  if (layout === "news") {
    return <NewsView title={title} searchParams={searchParams} />;
  }

  // The shop and artists frames match their own routes, so a page typed as one
  // of those listings sits where its index does.
  // Each frame is marked `data-listing-page`: the page is the listing, so
  // paging it goes back to the top of the page, as the section routes' own
  // lists do, rather than to the start of the block inside it.
  const frame = (children: ReactNode) => {
    switch (layout) {
      case "products":
        return (
          <section data-listing-page className="pb-20 pt-6">
            {children}
          </section>
        );
      // Full width, so the body's event listings get the homepage's grid.
      // Positioned so the listing's page numbers can sit level with the title.
      case "events":
        return (
          <FullWidthLayout>
            <div data-listing-page className="relative flex flex-col gap-12">
              {title ? <p className="text-sm text-primary">{title}</p> : null}
              {children}
            </div>
          </FullWidthLayout>
        );
      case "profiles":
        return (
          <div data-listing-page>
            <TwoColumnLayout>
              <ColumnLeft className="text-sm text-secondary">
                {title ? <p className="pb-8 text-primary">{title}</p> : null}
              </ColumnLeft>
              <ColumnRight>{children}</ColumnRight>
            </TwoColumnLayout>
          </div>
        );
    }
  };

  // Nothing to draw means no frame either, or the page is a screenful of
  // padding above an empty column.
  if (!content || !hasRenderableContent(content)) {
    return null;
  }

  return frame(
    <VenueContent
      className={pageBodyStyles}
      content={content}
      contentStyles={
        layout === "events" ? eventListPageComponents : contentComponents
      }
      components={contentHandlers}
      searchParams={searchParams}
    />,
  );
};
