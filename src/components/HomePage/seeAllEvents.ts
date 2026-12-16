import { resolvePageHref } from "@/components/utils/pageHref";

/** The page the homepage's "see all upcoming events" link opens by default. */
export const DEFAULT_SEE_ALL_EVENTS_SLUG = "live";

/**
 * The homepage's "see all upcoming events" link, from the See All Events Link
 * setting in the template config (`seeAllEventsSlug`).
 *
 * The setting is a page slug, such as `program`, and links to that page in the
 * current language the way the nav would: /p/program, or /events for a slug
 * that owns a route of its own. Slashes around it are dropped, so `/program/`
 * works too; a slug with a slash inside it is taken as a path, and a full
 * `http(s)://` address is used as it is. Empty, or no setting at all, links to
 * the `live` page.
 */
export const seeAllEventsHrefOf = (config: Record<string, unknown>): string => {
  const setting =
    typeof config.seeAllEventsSlug === "string"
      ? config.seeAllEventsSlug.trim()
      : "";

  if (/^https?:\/\//i.test(setting)) {
    return setting;
  }

  const slug = setting.replace(/^\/+|\/+$/g, "") || DEFAULT_SEE_ALL_EVENTS_SLUG;

  return slug.includes("/")
    ? `/${slug}`
    : resolvePageHref({ slug, parentId: null }).href;
};
