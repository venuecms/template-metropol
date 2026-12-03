import { Params } from "@/types";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Suspense } from "react";

import { QueryProvider } from "@/lib/providers/QueryProvider";
import { VenueProvider } from "@/lib/utils/VenueProvider";

import { Footer } from "@/components/Footer";
import { NavigationProgress } from "@/components/NavigationProgress";
import { SearchProvider } from "@/components/Search/provider";
import { SearchResultsLayout } from "@/components/SearchResults";
import { SiteHeader } from "@/components/SiteHeader";
import { ThemedBody } from "@/components/ThemedBody";
import { setupSSR } from "@/components/utils";

import "../../globals.css";
import Loading from "./loading";

/**
 * Sites with their own favicon, by site key, in public/favicons. Every other
 * site gets the default.
 */
const FAVICONS: Record<string, { href: string; type: string }> = {
  "metropol-bratislava": {
    href: "/favicons/metropol-bratislava.svg",
    type: "image/svg+xml",
  },
};

const DEFAULT_FAVICON = { href: "/favicon.svg", type: "image/svg+xml" };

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
  const favicon = FAVICONS[siteKey] ?? DEFAULT_FAVICON;

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {/* React hoists this into <head>. */}
      <link rel="icon" href={favicon.href} type={favicon.type} />
      <QueryProvider>
        <VenueProvider siteKey={siteKey}>
          <SearchProvider>
            <Suspense fallback={null}>
              <NavigationProgress />
            </Suspense>
            <Suspense fallback={<Loading />}>
              <ThemedBody>
                <SiteHeader />
                <SearchResultsLayout>{children}</SearchResultsLayout>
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
      <body className="m-auto bg-background px-6 font-regular text-primary antialiased sm:max-w-[96rem] sm:px-12">
        <Suspense fallback={<Loading />}>
          <LayoutContent params={params}>{children}</LayoutContent>
        </Suspense>
      </body>
    </html>
  );
};

export default RootLayout;
