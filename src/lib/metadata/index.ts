import { Params } from "@/types";
import {
  type LocalizedContent,
  MediaItem,
  type Site,
  getLocalizedContent,
} from "@venuecms/sdk-next";
import { getSite } from "@venuecms/sdk-next";
import { getTranslations } from "next-intl/server";
import removeMarkdown from "remove-markdown";

import { getPublicImage, setupSSR } from "@/components/utils";

type LocalizedItem = {
  image?: MediaItem;
  localizedContent: Array<LocalizedContent>;
};

type Metadata = {
  title: string;
  siteName: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;

  content: string;
  shortContent: string;
};

/**
 * The site's own description in the given locale, as plain text: the
 * description edited under Site Settings (the website's localized content,
 * the text the homepage shows), or the site-level description when the
 * website has none. Undefined when both are empty.
 */
export const getSiteDescription = (site: Site, locale: string) => {
  const webSite = site.webSites?.[0];
  const text = webSite?.localizedContent?.length
    ? getLocalizedContent(webSite.localizedContent, locale).content?.content
    : site.description;

  return (text && removeMarkdown(text).trim()) || undefined;
};

export const getLocalizedMetadata = ({
  locale,
  item,
  site,
  overrides = {},
  fallbackTitle,
}: {
  locale: string;
  item?: LocalizedItem;
  site: Site;
  overrides?: Partial<Metadata>;
  /** The title to use when the item has none, or there is no item. */
  fallbackTitle?: string;
}) => {
  const { content } = item?.localizedContent
    ? getLocalizedContent(item?.localizedContent, locale)
    : {};

  const {
    title: itemTitle,
    content: description,
    shortContent,
    metaTitle,
    metaDescription,
    keywords,
  } = content ?? overrides;
  const title = itemTitle || fallbackTitle;

  // Plain text of the item's body, or undefined when it holds none: a body that
  // is only an embed or blank lines strips down to whitespace.
  const plainDescription =
    (description && removeMarkdown(description).trim()) || undefined;

  // When the item has no text of its own, describe it with the site's.
  const siteDescription = getSiteDescription(site, locale);

  const getOpenGraphFromLocalizedContent = (item?: LocalizedItem) => {
    const imageUrl = item?.image && getPublicImage(item.image);
    const siteImageUrl = site.image && getPublicImage(site.image);

    const trimDescription = plainDescription?.split("\n")[0];
    return {
      title: metaTitle || title,
      description:
        metaDescription ||
        shortContent ||
        trimDescription ||
        siteDescription?.split("\n")[0],
      siteName: site.name,
      ...(item?.image && imageUrl
        ? {
            images: [
              {
                width: item.image.metadata?.width,
                height: item.image.metadata?.height,
                url: imageUrl,
              },
            ],
          }
        : {
            images: [
              {
                width: site.image?.metadata?.width,
                height: site.image?.metadata?.height,
                url: siteImageUrl,
              },
            ],
          }),
      locale,
      type: "website",
      ...overrides,
    };
  };

  return {
    title: `${site.name}${title ? ` - ${title}` : ""}`,
    description:
      metaDescription ||
      shortContent ||
      plainDescription ||
      siteDescription,
    keywords: keywords?.split(", "),
    openGraph: getOpenGraphFromLocalizedContent(item),
    ...overrides,
  };
};

/** A translated name, as a namespace and key in the dictionaries. */
type SectionTitle = { namespace: string; key: string };

// Gets metadata for a single item that is queried by a slug. A section route
// (such as /events) passes the CMS page that may stand in for it, and its
// translated name to title the page when there is no such page or it has no
// title.
export const getGenerateMetadata =
  (
    getItem: (params: { slug: string }) => Promise<{ data: any }>,
    { sectionTitle }: { sectionTitle?: SectionTitle } = {},
  ) =>
  async ({ params }: { params: Promise<Params & { slug: string }> }) => {
    try {
      const { slug, locale } = await params;
      await setupSSR({ params });

      const [{ data: site }, { data: item }] = await Promise.all([
        getSite(),
        getItem({ slug }),
      ]);

      if (!site) {
        return {};
      }

      // No item (a section such as /events with no CMS page of its own): fall
      // back to the site's own title and description rather than none at all.
      const fallbackTitle = sectionTitle
        ? (
            await getTranslations({
              locale,
              namespace: sectionTitle.namespace,
            })
          )(sectionTitle.key)
        : undefined;

      const metadata = getLocalizedMetadata({
        locale,
        item: item ?? undefined,
        site,
        fallbackTitle,
      });

      return metadata;
    } catch (e) {
      return {};
    }
  };
