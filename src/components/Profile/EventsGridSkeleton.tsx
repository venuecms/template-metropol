import { cn } from "@/lib/utils";

import { EventsList } from "@/components/EventList";
import { Skeleton } from "@/components/ui/Input/Skeleton";

/**
 * A line of a card's text while it loads: as tall as the text's own line (a
 * non-breaking space sets it), the bar across most of it.
 */
export const TextLine = ({ className }: { className: string }) => (
  <div className="relative">
    {" "}
    <Skeleton
      className={cn("absolute inset-y-[0.2em] left-0 h-auto", className)}
    />
  </div>
);

/**
 * EventsGrid's cards while their events load, laid out as ListEvent lays out
 * a card, in EventsGrid's own grid: the 16:9 image, then the date, title and
 * location (most cards show one) at the grid's text size, so the events land
 * where these stood.
 */
export const EventsGridSkeleton = ({
  numElements = 2,
}: {
  numElements?: number;
}) => (
  <EventsList className="gap-y-4 lg:grid-cols-3">
    {Array.from({ length: numElements }).map((_, index) => (
      <div key={index} className="flex flex-col pb-8">
        <div className="w-full pb-3">
          <Skeleton className="aspect-video h-auto" />
        </div>
        <TextLine className="w-1/3" />
        <TextLine className="w-3/4" />
        <TextLine className="w-1/2" />
      </div>
    ))}
  </EventsList>
);
