import { getGenerateMetadata } from "@/lib";
import { Params } from "@/types";
import { type SearchParams, getPage } from "@venuecms/sdk-next";
import { Suspense } from "react";

import { PageByType, drawsByType } from "@/components/Page/PageByType";
import {
  ProductsListSection,
  ProductsListSkeleton,
} from "@/components/ShopPage";
import { setupSSR } from "@/components/utils";

export const generateMetadata = getGenerateMetadata(
  () => getPage({ slug: "shop" }),
  { sectionTitle: { namespace: "shop", key: "shop" } },
);

type ProductsPageProps = {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
};

const ProductsPage = ({ params, searchParams }: ProductsPageProps) => (
  <Suspense fallback={<ProductsListSkeleton />}>
    <ProductsContent params={params} searchParams={searchParams} />
  </Suspense>
);

const ProductsContent = async ({ params, searchParams }: ProductsPageProps) => {
  const { locale } = await params;
  await setupSSR({ params });

  // As at /events: a root page slugged "shop" is linked here, so it is drawn
  // as its type says, unless it has nothing to draw.
  const { data: page } = await getPage({ slug: "shop" });

  if (drawsByType(page, locale)) {
    return <PageByType page={page} searchParams={await searchParams} />;
  }

  const currentPage = parseInt((await searchParams)?.page as string, 10) || 0;

  return <ProductsListSection locale={locale} currentPage={currentPage} />;
};

export default ProductsPage;
