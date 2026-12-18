import { describe, expect, it, vi } from "vitest";

const getNews = vi.fn();
vi.mock("@venuecms/sdk-next", () => ({ getNews: () => getNews() }));

const { getNewsRecords } = await import("./utils");

describe("getNewsRecords", () => {
  it("leaves out an article published without a slug", async () => {
    getNews.mockResolvedValue({
      data: {
        records: [
          { slug: "", date: "2026-12-14" },
          { slug: "summer", date: "2026-07-22" },
          { slug: "start", date: "2026-07-16" },
        ],
      },
    });

    expect((await getNewsRecords()).map(({ slug }) => slug)).toEqual([
      "summer",
      "start",
    ]);
  });

  it("is empty when there is no news", async () => {
    getNews.mockResolvedValue({ data: undefined });
    expect(await getNewsRecords()).toEqual([]);
  });
});
