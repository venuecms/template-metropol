import { NextIntlClientProvider } from "next-intl";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it } from "vitest";

import messages from "@/lib/i18n/dictionaries/en.json";

import { ShowAllEvents } from "./ShowAllEvents";

const render = async () => {
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ShowAllEvents className="grid grid-cols-2">
        <a href="/en/events/more">More</a>
      </ShowAllEvents>
    </NextIntlClientProvider>,
  );
  await stream.allReady;

  return new Response(stream).text();
};

describe("ShowAllEvents", () => {
  it("renders the rest hidden, behind the button", async () => {
    const html = await render();

    // In the page already, and hidden: `hidden` wins over the grid's
    // display, which tailwind-merge drops.
    expect(html).toContain('href="/en/events/more"');
    expect(html).toMatch(/id="([^"]+)" class="grid-cols-2 hidden"/);
    expect(html).toContain("Show All Events");
    // The button names the list it shows.
    const id = html.match(/id="([^"]+)" class="grid-cols-2 hidden"/)?.[1];
    expect(html).toContain(`aria-controls="${id}"`);
    expect(html).toContain('aria-expanded="false"');
  });
});
