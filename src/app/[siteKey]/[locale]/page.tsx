import { getLocalizedMetadata } from "@/lib";
import { Params } from "@/types";
import { type SearchParams, getSite } from "@venuecms/sdk-next";

import { EventsSection } from "@/components/HomePage/EventsSection";
import { FeaturedEventsSection } from "@/components/HomePage/FeaturedEventsSection";
import { ProductsSection } from "@/components/HomePage/ProductsSection";
import { SiteContentSection } from "@/components/HomePage/SiteContentSection";
import { setupSSR } from "@/components/utils";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}) => {
  const { locale } = await params;
  await setupSSR({ params });

  const { data: site } = await getSite();
  if (!site) {
    return {};
  }

  // The description edited under Site Settings is the website's localized
  // content: the same text SiteContent shows on the homepage. Fall back to the
  // site-level description only when the website has none, as SiteContent does.
  const webSite = site.webSites?.[0];
  const metadata = webSite?.localizedContent?.length
    ? getLocalizedMetadata({
        locale,
        site,
        item: { localizedContent: webSite.localizedContent },
      })
    : getLocalizedMetadata({
        locale,
        site,
        overrides: {
          content: site.description ?? undefined,
        },
      });

  return metadata;
};

const Home = async ({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  // Handed down unawaited: the site description can hold a listing block, and
  // its pager needs the URL. Awaiting here would pull the whole home page out
  // of the prerendered shell, so the wait happens inside SiteContentSection's
  // Suspense boundary instead.
  searchParams: Promise<SearchParams>;
}) => {
  await setupSSR({ params });
  const { locale } = await params;

  return (
    <>
      <FeaturedEventsSection locale={locale} />
      <EventsSection />
      <ProductsSection />
      <SiteContentSection locale={locale} searchParams={searchParams} />
    </>
  );
};

export default Home;
