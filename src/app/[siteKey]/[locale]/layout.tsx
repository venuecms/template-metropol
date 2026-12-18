import { Params } from "@/types";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Suspense } from "react";

import { QueryProvider } from "@/lib/providers/QueryProvider";
import { VenueProvider } from "@/lib/utils/VenueProvider";

import { Footer } from "@/components/Footer";
import { HtmlLang } from "@/components/HtmlLang";
import { NavigationProgress } from "@/components/NavigationProgress";
import { SearchProvider } from "@/components/Search/provider";
import { SearchResultsLayout } from "@/components/SearchResults";
import { SiteHeader } from "@/components/SiteHeader";
import { ThemedBody } from "@/components/ThemedBody";
import { setupSSR } from "@/components/utils";

import "../../globals.css";
import Loading from "./loading";

const LayoutContent = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<Params>;
}) => {
  const { locale, siteKey } = await params;
  await setupSSR({ params });
  const messages = await getMessages();

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryProvider>
        <VenueProvider siteKey={siteKey}>
          <HtmlLang locale={locale} />
          <SearchProvider>
            <Suspense fallback={null}>
              <NavigationProgress />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <ThemedBody siteKey={siteKey}>
                <SiteHeader />
                {/* A flex column like its parent, so the page's sections
                    lay out as they did when they were the parent's items. */}
                <main className="flex flex-col">
                  <SearchResultsLayout>{children}</SearchResultsLayout>
                </main>
                <Footer />
              </ThemedBody>
            </Suspense>
          </SearchProvider>
        </VenueProvider>
      </QueryProvider>
    </NextIntlClientProvider>
  );
};

const RootLayout = ({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<Params>;
}>) => {
  return (
    <html suppressHydrationWarning>
      <head>
        {/* In the head itself, not streamed in with the layout below, so
            browsers find it. The proxy serves each site's own icon here;
            see SITE_FAVICONS in src/proxy.ts. */}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body className="m-auto bg-background px-6 font-regular text-primary antialiased sm:max-w-[96rem] sm:px-12">
        <Suspense fallback={<Loading />}>
          <LayoutContent params={params}>{children}</LayoutContent>
        </Suspense>
      </body>
    </html>
  );
};

export default RootLayout;
