import { getGenerateMetadata } from "@/lib";
import { Params } from "@/types";
import { type SearchParams, getPage } from "@venuecms/sdk-next";
import { Suspense } from "react";

import { EventsListSection, EventsListSkeleton } from "@/components/EventsPage";
import { PageByType, drawsByType } from "@/components/Page/PageByType";
import { setupSSR } from "@/components/utils";

export const generateMetadata = getGenerateMetadata(
  () => getPage({ slug: "events" }),
  { sectionTitle: { namespace: "events", key: "events" } },
);

type EventsPageProps = {
  params: Promise<Params>;
  // Read here and handed down because only a route segment can: a listing block
  // sits too deep inside the content to ask for the URL it is being paged by.
  searchParams: Promise<SearchParams>;
};

const EventsPage = ({ params, searchParams }: EventsPageProps) => (
  <Suspense fallback={<EventsListSkeleton />}>
    <EventsContent params={params} searchParams={searchParams} />
  </Suspense>
);

// The nav sends a root page slugged "events" here rather than to /p/events,
// so that page is drawn as its type says. A site without one, or with one that
// has nothing in it, gets the template's own list of upcoming events.
const EventsContent = async ({ params, searchParams }: EventsPageProps) => {
  const { locale } = await params;
  await setupSSR({ params });

  const { data: page } = await getPage({ slug: "events" });

  if (!drawsByType(page, locale)) {
    return <EventsListSection locale={locale} />;
  }

  return <PageByType page={page} searchParams={await searchParams} />;
};

export default EventsPage;
