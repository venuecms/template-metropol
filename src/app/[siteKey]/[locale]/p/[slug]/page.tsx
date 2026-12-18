import { Page } from "@/components";
import { getGenerateMetadata } from "@/lib";
import { Params } from "@/types";
import { type SearchParams, getLocalizedContent } from "@venuecms/sdk-next";
import { getPage } from "@venuecms/sdk-next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SiteContentSkeleton } from "@/components/HomePage/LoadingSkeletons";
import { PageListing } from "@/components/PageListing";
import { setupSSR } from "@/components/utils";
import { resolvePageListingLayout } from "@/components/utils/pageLayout";

export const generateMetadata = getGenerateMetadata(getPage);

type PageProps = {
  params: Promise<{ slug: string } & Params>;
  // Read here and handed down because only a route segment can: a listing block
  // sits too deep inside the content to ask for the URL it is being paged by.
  searchParams: Promise<SearchParams>;
};

const PagePage = ({ params, searchParams }: PageProps) => (
  <Suspense fallback={<SiteContentSkeleton />}>
    <PageContent params={params} searchParams={searchParams} />
  </Suspense>
);

const PageContent = async ({ params, searchParams }: PageProps) => {
  const { slug, locale } = await params;
  await setupSSR({ params });

  // Awaited out here, alongside `params`, rather than at the call sites below:
  // the catch turns anything thrown into a 404, and a dynamic-rendering bailout
  // thrown by reading the URL has to reach the framework, not become a
  // not-found page.
  const resolvedSearchParams = await searchParams;

  try {
    const { data: page } = await getPage({ slug });

    if (!page) {
      notFound();
    }

    const listingLayout = resolvePageListingLayout(page.type);

    if (listingLayout) {
      const { content } = getLocalizedContent(page.localizedContent, locale);

      return (
        <PageListing
          layout={listingLayout}
          title={content.title ?? undefined}
          content={content}
          searchParams={resolvedSearchParams}
        />
      );
    }

    return <Page page={page} searchParams={resolvedSearchParams} />;
  } catch (error) {
    console.error(error);
    notFound();
  }
};

export default PagePage;
