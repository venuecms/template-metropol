/**
 * Where a pager leaves the reader's viewport.
 *
 * Kept apart from index.test.tsx because it has to stub `@/lib/i18n` to observe
 * what never reaches the DOM: `scroll` is an instruction to Next's router and
 * the click handler is a function, so SSR'd HTML shows neither. That file
 * renders the real next-intl Link and pins hrefs; this one trades that for
 * prop visibility.
 *
 * What is pinned: following a page link takes the reader, at once, to where
 * the new page starts, and tags the navigation with the direction it pages in
 * so the records can swipe that way. For a listing block that is the block's own top — it sits
 * part-way down an article, and the top of the page would throw the reader out
 * of what they were reading. For a pager that owns its page it is the top.
 */
import type { ListingPagination } from "@venuecms/sdk-next";
import { NextIntlClientProvider } from "next-intl";
import type { MouseEvent, ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "@/lib/i18n/dictionaries/en.json";

import { PaginatedListing } from "@/components/ListingBlock/ListingPager";

import { PaginationLinks } from "./index";

const clicks: Array<(event: MouseEvent<HTMLAnchorElement>) => void> = [];

vi.mock("@/lib/i18n", () => ({
  Link: ({
    href,
    scroll,
    transitionTypes,
    onClick,
    children,
  }: {
    href: string;
    scroll?: boolean;
    transitionTypes?: string[];
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    children: ReactNode;
  }) => {
    if (onClick) clicks.push(onClick);
    return (
      <a
        href={href}
        data-scroll={String(scroll)}
        data-transition={transitionTypes?.join(" ")}
      >
        {children}
      </a>
    );
  },
}));

const render = async (node: ReactNode) => {
  clicks.length = 0;
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );
  await stream.allReady;
  return new Response(stream).text();
};

/**
 * Clicks a pager link whose nearest `[data-listing]` is `listing`, inside a
 * `[data-listing-page]` when `onListingPage` says so.
 */
const click = (
  listing: { scrollIntoView: () => void } | null,
  onListingPage = false,
) =>
  clicks[0]({
    currentTarget: {
      closest: (selector: string) =>
        selector === "[data-listing-page]"
          ? onListingPage
            ? {}
            : null
          : listing,
    },
  } as unknown as MouseEvent<HTMLAnchorElement>);

const stubWindow = () => {
  const scrollTo = vi.fn();
  vi.stubGlobal("window", { scrollTo });
  return scrollTo;
};

/** Both directions live, which is what puts two anchors in the output. */
const pagination = (): ListingPagination => ({
  page: 1,
  pageNumber: 2,
  pageSize: 10,
  count: 30,
  pageCount: 3,
  hasPrev: true,
  hasNext: true,
  links: {
    param: "evt",
    prevHref: "?",
    nextHref: "?evt=2",
    hrefs: [],
  },
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PaginationLinks", () => {
  it("turns off Next's instant jump in both directions", async () => {
    const html = await render(
      <PaginationLinks prevHref="/archive?page=1" nextHref="/archive?page=3" />,
    );

    expect(html.match(/data-scroll="false"/g)).toHaveLength(2);
    expect(html).not.toContain('data-scroll="true"');
  });

  it("tags each direction for the swipe", async () => {
    const html = await render(
      <PaginationLinks prevHref="/archive?page=1" nextHref="/archive?page=3" />,
    );

    expect(html).toMatch(/page=1"[^>]*data-transition="page-back"/);
    expect(html).toMatch(/page=3"[^>]*data-transition="page-forward"/);
  });

  it("goes to the top of a page it owns", async () => {
    await render(
      <PaginationLinks prevHref="/archive?page=1" nextHref="/archive?page=3" />,
    );
    const scrollTo = stubWindow();

    click(null);

    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
  });
});

describe("PaginatedListing", () => {
  it("marks where the listing starts", async () => {
    const html = await render(
      <PaginatedListing
        pagination={pagination()}
        records={[{ id: "one" }]}
        label="Events"
      >
        <p>records</p>
      </PaginatedListing>,
    );

    expect(html).toMatch(/<div data-listing="[^"]*"><p>records<\/p>/);
  });

  it("scrolls to the listing's own top, not the page's", async () => {
    await render(
      <PaginatedListing
        pagination={pagination()}
        records={[{ id: "one" }]}
        label="Events"
      >
        <p>records</p>
      </PaginatedListing>,
    );
    const scrollTo = stubWindow();
    const listing = { scrollIntoView: vi.fn() };

    click(listing);

    expect(listing.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("goes to the top on a page that is the listing", async () => {
    await render(
      <PaginatedListing
        pagination={pagination()}
        records={[{ id: "one" }]}
        label="Events"
      >
        <p>records</p>
      </PaginatedListing>,
    );
    const scrollTo = stubWindow();
    const listing = { scrollIntoView: vi.fn() };

    click(listing, true);

    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(listing.scrollIntoView).not.toHaveBeenCalled();
  });
});
