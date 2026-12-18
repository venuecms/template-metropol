import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it } from "vitest";

import messages from "@/lib/i18n/dictionaries/en.json";

import { PageNumbers } from "./PageNumbers";

const render = async (node: ReactNode) => {
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );
  await stream.allReady;
  return new Response(stream).text();
};

// The SDK hands back query strings, so the block keeps whatever route it is on.
const hrefs = ["?", "?evt=1", "?evt=2"];

describe("PageNumbers", () => {
  it("underlines the current page and links the others", async () => {
    const html = await render(
      <PageNumbers hrefs={hrefs} current={2} label="Events pages" />,
    );

    expect(html).toContain(
      '<span aria-current="page" class="underline underline-offset-4">2</span>',
    );
    expect(html).toMatch(/aria-label="Page 1"[^>]*href="[^"]*\?"/);
    expect(html).toMatch(/aria-label="Page 3"[^>]*href="[^"]*\?evt=2"/);
    expect(html).not.toContain("evt=1");
  });

  it("draws nothing for a single page", async () => {
    const html = await render(
      <PageNumbers hrefs={["?"]} current={1} label="Events pages" />,
    );

    expect(html).toBe("");
  });
});
