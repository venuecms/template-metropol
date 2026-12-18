import { NewsView } from "@/components";
import { getGenerateMetadata } from "@/lib";
import { Params } from "@/types";
import { type SearchParams, getPage } from "@venuecms/sdk-next";
import { Suspense } from "react";

import { NewsSkeleton } from "@/components/HomePage/LoadingSkeletons";
import { setupSSR } from "@/components/utils";

export const generateMetadata = getGenerateMetadata(
  () => getPage({ slug: "news" }),
  { sectionTitle: { namespace: "news", key: "news" } },
);

type NewsPageProps = {
  params: Promise<Params>;
  // Read here and handed down because only a route segment can: a listing block
  // sits too deep inside the content to ask for the URL it is being paged by.
  searchParams: Promise<SearchParams>;
};

const NewsPage = ({ params, searchParams }: NewsPageProps) => (
  <Suspense fallback={<NewsSkeleton />}>
    <NewsContent params={params} searchParams={searchParams} />
  </Suspense>
);

const NewsContent = async ({ params, searchParams }: NewsPageProps) => {
  await setupSSR({ params });

  return <NewsView searchParams={await searchParams} />;
};

export default NewsPage;
