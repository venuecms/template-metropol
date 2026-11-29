import { Suspense } from "react";

import { ErrorBoundary } from "@/components/utils/ErrorBoundary";

import { FeaturedEventsError } from "./ErrorFallbacks";
import { FeaturedEventsContent } from "./FeaturedEventsContent";
import { FeaturedEventsSkeleton } from "./LoadingSkeletons";

export function FeaturedEventsSection({
  locale,
  siteKey,
}: {
  locale: string;
  siteKey: string;
}) {
  return (
    <ErrorBoundary fallback={<FeaturedEventsError />}>
      <Suspense fallback={<FeaturedEventsSkeleton />}>
        <FeaturedEventsContent locale={locale} siteKey={siteKey} />
      </Suspense>
    </ErrorBoundary>
  );
}
