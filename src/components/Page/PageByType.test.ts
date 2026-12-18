import type { Page } from "@venuecms/sdk-next";
import { describe, expect, it } from "vitest";

import { drawsByType } from "./PageByType";

const page = (body: Record<string, unknown>) =>
  ({
    id: "page-id",
    slug: "archive",
    type: "CONTENT",
    localizedContent: [
      { siteId: "site-id", locale: "en", title: "Archive", ...body },
    ],
  }) as unknown as Page;

describe("drawsByType", () => {
  it("leaves the route's own list to a site with no such page", () => {
    expect(drawsByType(null, "en")).toBe(false);
  });

  it("leaves it to a page that only titles the section", () => {
    // What a cleared editor saves: a doc holding one empty paragraph.
    const empty = page({
      contentJSON: { type: "doc", content: [{ type: "paragraph" }] },
    });

    expect(drawsByType(empty, "en")).toBe(false);
  });

  it("draws a page with a body", () => {
    const withBody = page({
      contentJSON: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Hi" }] },
        ],
      },
    });

    expect(drawsByType(withBody, "en")).toBe(true);
  });
});
