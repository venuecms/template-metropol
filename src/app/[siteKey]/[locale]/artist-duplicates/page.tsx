import { Params } from "@/types";
import type { Metadata } from "next";

import { ProfileDuplicates } from "@/components/ProfileDuplicates";
import { setupSSR } from "@/components/utils";

/**
 * A working page for whoever keeps the roster tidy, not for visitors: it is
 * linked from nowhere and kept out of search engines.
 */
export const metadata: Metadata = {
  title: "Possible duplicate artists",
  robots: { index: false, follow: false },
};

const ArtistDuplicatesPage = async ({
  params,
}: {
  params: Promise<Params>;
}) => {
  const { locale } = await params;
  await setupSSR({ params });

  return <ProfileDuplicates locale={locale} />;
};

export default ArtistDuplicatesPage;
