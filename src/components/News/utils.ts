import { getNews } from "@venuecms/sdk-next";

export const NEWS_PAGE_SIZE = 8;

const NEWS_FETCH_LIMIT = 100;

// Ordered newest-first. Cached per request so sidebar, article nav and the
// news view all share a single fetch.
//
// Only articles with a slug: one published without one has no address to
// link to or open, and as the newest it sent the whole news view to 404.
export const getNewsRecords = async () => {
  const { data } = await getNews({
    limit: NEWS_FETCH_LIMIT,
    dir: "desc",
  });
  return (data?.records ?? []).filter((record) => !!record.slug);
};
