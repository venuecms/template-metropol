/**
 * A pasted SmartEmailing form URL, from the editor's `linkCard` node to the
 * form on the page. Rendered through the real SDK renderer with the template's
 * handler map, as authors' content is.
 */
import { type LocalizedContent, VenueContent } from "@venuecms/sdk-next";
import { NextIntlClientProvider } from "next-intl";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import messages from "@/lib/i18n/dictionaries/en.json";
import { VenueProvider } from "@/lib/utils/VenueProvider";

import { contentComponents, contentHandlers } from "../ListingBlock";
import { smartEmailingFormAction } from "./smartEmailing";

vi.mock("next/server", () => ({ connection: async () => {} }));

const FORM_URL =
  "https://app.smartemailing.cz/public/web-forms-v2/display-form/692241-s1y2typun4zvqsrpyfmw48a4w5ks71rbuuzfs9rjm64pqaj0353om0x973jkygg0yv75nkcg5bhv8zl1wn589xn6n6eso7qalw84";

const withCard = (attrs: Record<string, unknown>) =>
  ({
    siteId: "site-id",
    locale: "en",
    contentJSON: { type: "doc", content: [{ type: "linkCard", attrs }] },
  }) as unknown as LocalizedContent;

const render = async (node: React.ReactNode) => {
  const stream = await renderToReadableStream(
    <NextIntlClientProvider locale="en" messages={messages}>
      <VenueProvider siteKey="test-site">{node}</VenueProvider>
    </NextIntlClientProvider>,
  );
  await stream.allReady;
  return new Response(stream).text();
};

describe("smartEmailingFormAction", () => {
  it("accepts a display-form URL", () => {
    expect(smartEmailingFormAction(FORM_URL)).toBe(FORM_URL);
  });

  it("drops a query string and surrounding space", () => {
    expect(smartEmailingFormAction(` ${FORM_URL}?utm_source=x `)).toBe(
      FORM_URL,
    );
  });

  it.each([
    ["another host", FORM_URL.replace("app.smartemailing.cz", "example.com")],
    ["plain http", FORM_URL.replace("https:", "http:")],
    ["another SmartEmailing page", "https://app.smartemailing.cz/login"],
    ["not a URL", "display-form/692241-abc"],
    ["no value", undefined],
  ])("rejects %s", (_, href) => {
    expect(smartEmailingFormAction(href)).toBeNull();
  });
});

describe("linkCard in content", () => {
  it("draws a SmartEmailing link as a form posting to it", async () => {
    const html = await render(
      <VenueContent
        content={withCard({ href: FORM_URL, title: "SmartEmailing" })}
        contentStyles={contentComponents}
        components={contentHandlers}
      />,
    );

    expect(html).toContain(`action="${FORM_URL}"`);
    expect(html).toContain('method="post"');
    expect(html).toContain('name="fields[df_emailaddress]"');
    expect(html).toContain('name="_do"');
    expect(html).toContain(messages.signup.submit);
    expect(html).not.toContain(`href="${FORM_URL}"`);
  });

  it("draws any other link card exactly as the SDK does", async () => {
    const card = withCard({
      href: "https://example.com/post",
      title: "A post",
      description: "About it",
      site: "example.com",
      image: "https://example.com/a.jpg",
    });

    const ours = await render(
      <VenueContent
        content={card}
        contentStyles={contentComponents}
        components={contentHandlers}
      />,
    );
    const sdk = await render(
      <VenueContent content={card} contentStyles={contentComponents} />,
    );

    expect(ours).toContain('href="https://example.com/post"');
    expect(ours).toBe(sdk);
  });
});
