import { getGenerateMetadata } from "@/lib";
import { Params } from "@/types";
import { type SearchParams, getLocalizedContent } from "@venuecms/sdk-next";
import { getEvents, getPage, getSite } from "@venuecms/sdk-next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { isPastEvent } from "@/components/Event/past";
import { EventsList, ListEvent } from "@/components/EventList";
import { EventsListSkeleton } from "@/components/EventsPage";
import { PageByType, drawsByType } from "@/components/Page/PageByType";
import { SubPages } from "@/components/Page/SubPages";
import { Pagination } from "@/components/Pagination";
import { PageSwipe } from "@/components/Pagination/PageSwipe";
import { ColumnLeft, ColumnRight, TwoColumnLayout } from "@/components/layout";
import { setupSSR } from "@/components/utils";

export const generateMetadata = getGenerateMetadata(
  () => getPage({ slug: "archive" }),
  { sectionTitle: { namespace: "events", key: "archive" } },
);

const ITEMS_PER_PAGE = 50;

type ArchivePageProps = {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
};

const ArchivePage = ({ params, searchParams }: ArchivePageProps) => (
  <Suspense fallback={<EventsListSkeleton />}>
    <ArchiveContent params={params} searchParams={searchParams} />
  </Suspense>
);

const ArchiveContent = async ({ params, searchParams }: ArchivePageProps) => {
  const { locale } = await params;
  await setupSSR({ params });

  // As at /events: a root page slugged "archive" is linked here, so it is
  // drawn as its type says, unless it has nothing to draw.
  const { data: archivePage } = await getPage({ slug: "archive" });

  if (drawsByType(archivePage, locale)) {
    return <PageByType page={archivePage} searchParams={await searchParams} />;
  }

  const currentPage = parseInt((await searchParams)?.page as string, 10) || 0;

  await connection();

  // Round down to nearest minute for better cache hits
  const now = new Date();
  now.setSeconds(0, 0);
  const nowRoundedToMinute = now.getTime();

  const [{ data: events }, { data: page }, { data: site }, t] =
    await Promise.all([
      getEvents({
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        lt: nowRoundedToMinute,
        dir: "desc",
      }),
      getPage({ slug: "archive" }),
      getSite(),
      getTranslations("events"),
    ]);

  if (!site) {
    notFound();
  }

  const pageTitle = page
    ? getLocalizedContent(page.localizedContent, locale).content.title
    : t("archive");

  // The endpoint's `lt` bounds the start, so an event under way comes back
  // too; it belongs in the archive only once it has ended. Paging still counts
  // what the endpoint returned, which is what its pages are made of.
  const pastEvents =
    events?.records.filter((event) => isPastEvent(event, now)) ?? [];

  // Calculate total pages
  const totalPages = events?.count
    ? Math.ceil(events.count / ITEMS_PER_PAGE)
    : 100;

  return (
    <TwoColumnLayout>
      <ColumnLeft className="text-sm text-secondary">
        <p className="font-medium text-primary">{pageTitle}</p>
      </ColumnLeft>
      <ColumnRight>
        <PageSwipe key={currentPage}>
          {pastEvents.length ? (
            <EventsList>
              {pastEvents.map((event) => (
                <ListEvent
                  key={event.id}
                  event={event}
                  site={site}
                  withTime={false}
                  dateTemplate={"d MMMM yyyy"}
                />
              ))}
            </EventsList>
          ) : (
            <p>{t("no_events_found")}</p>
          )}
        </PageSwipe>
        {events?.records.length && totalPages > 1 ? (
          <Pagination
            currentPage={currentPage}
            totalPages={
              // TODO: a quick hack. we need to update the API
              events?.records.length < ITEMS_PER_PAGE ? currentPage : totalPages
            }
            baseUrl={`/archive`} // Use locale in base URL
          />
        ) : null}
        {page ? <SubPages parentId={page.id} /> : null}
      </ColumnRight>
    </TwoColumnLayout>
  );
};

export default ArchivePage;
