import { getGenerateMetadata } from "@/lib";
import { Params } from "@/types";
import { getLocalizedContent } from "@venuecms/sdk-next";
import { getEvents, getPage, getSite } from "@venuecms/sdk-next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { EventsList, ListEvent } from "@/components/EventList";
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

const ArchivePage = async ({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ page: string }>;
}) => {
  const { locale } = await params;
  await setupSSR({ params });

  const currentPage = parseInt((await searchParams)?.page as string, 10) || 0;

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
          {events?.records.length ? (
            <EventsList>
              {events.records.map((event) => (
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
