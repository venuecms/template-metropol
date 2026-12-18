import { Event } from "@/components";
import { getGenerateMetadata } from "@/lib";
import { Params } from "@/types";
import { type SearchParams, getEvent, getSite } from "@venuecms/sdk-next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  eventStructuredData,
  jsonLdScriptContent,
  siteOriginOf,
} from "@/components/Event/structuredData";
import { RelatedEvents, showsRelatedEvents } from "@/components/RelatedEvents";
import { setupSSR } from "@/components/utils";

export const generateMetadata = getGenerateMetadata(getEvent);

const EventsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string } & Params>;
  // Read here and handed down because only a route segment can: a listing block
  // sits too deep inside the content to ask for the URL it is being paged by.
  searchParams: Promise<SearchParams>;
}) => {
  const { slug, locale } = await params;
  await setupSSR({ params });

  const [{ data: event }, { data: site }, requestHeaders] = await Promise.all([
    getEvent({ slug }),
    getSite(),
    headers(),
  ]);

  if (!event || !site) {
    notFound();
  }

  const origin = siteOriginOf(site, requestHeaders);

  return (
    <>
      {origin ? (
        // Event data for search engines: Google's event rich results read it.
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScriptContent(
              eventStructuredData({ event, site, locale, origin }),
            ),
          }}
        />
      ) : null}
      <Event event={event} site={site} searchParams={await searchParams} />
      {showsRelatedEvents(site) ? (
        // Its own boundary: the related grid reads the clock and fetches more
        // events, and the event itself should not wait on either.
        <Suspense fallback={null}>
          <RelatedEvents event={event} site={site} />
        </Suspense>
      ) : null}
    </>
  );
};

export default EventsPage;
