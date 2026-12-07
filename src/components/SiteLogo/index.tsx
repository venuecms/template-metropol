import { Site } from "@venuecms/sdk-next";

import { Link } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { templateConfigOf } from "@/lib/utils/templateConfig";

import { VenueImage } from "@/components/VenueImage";

/** What the header shows for the site: its logo, its name, or both. */
export type LogoDisplay = "logo" | "text" | "both";

/**
 * The Logo Display setting, read from the template config. Anything else,
 * including no setting at all, is "logo", which is how the header behaved
 * before the setting existed.
 */
export const logoDisplayOf = (config: Record<string, unknown>): LogoDisplay => {
  switch (config.logoDisplay) {
    case "Text Only":
      return "text";
    case "Both":
      return "both";
    default:
      return "logo";
  }
};

export const SiteLogo = ({
  className,
  site,
}: {
  className?: string;
  site: Site;
}) => {
  const { name, image } = site;
  const display = logoDisplayOf(templateConfigOf(site));

  // A website record can carry its own logo, which outranks the site-wide image.
  // Takes the first record, as FeaturedEventsContent and EventsContent both do:
  // the template treats a site's website settings as a singleton, and nothing
  // here knows which of several websites the current request is being served as.
  const logo = site.webSites?.[0]?.logo ?? image;

  // Text Only skips the logo, and a site with no logo shows its name whatever
  // the setting, so the header is never empty.
  const headerImage =
    logo && display !== "text" ? (
      <VenueImage
        image={logo}
        // Sized from the base text size (`--sm`), so the logo follows the site's
        // Base Font Size setting and grows with the viewport as the text does.
        // `--logo-scale` is the Logo Scale setting; see ThemedBody/logoScale.
        className="h-[calc(var(--sm)*var(--logo-scale,1.5))] w-auto min-w-8 max-w-full object-contain object-left sm:max-w-[32rem]"
      />
    ) : null;

  // The name may wrap, with its lines set solid (no gap between them). Its box
  // is still at least one line of nav text tall (`text-sm`: `--sm` at a 1.5
  // line height), so a name on one line sits level with the nav as before.
  const nameClasses = "text-sm leading-none text-nav";

  if (!headerImage) {
    return (
      <h1
        className={cn(
          "flex min-h-[calc(var(--sm)*1.5)] items-center",
          nameClasses,
          className,
        )}
      >
        <Link href="/">{name}</Link>
      </h1>
    );
  }

  const isBoth = display === "both";

  // The link box is held to one line of nav text, so the header is as tall as
  // the nav whatever the Logo Scale. A larger logo, or a name wrapped onto two
  // lines, overflows it, centred, into the header's padding instead of pushing
  // the header taller; its width still takes up room in the row. With the name
  // beside it, the logo keeps its size and the name gives up width to wrap.
  const link = (
    <Link
      href="/"
      className={cn(
        "flex h-[calc(var(--sm)*1.5)] items-center gap-3",
        isBoth ? "min-w-0 [&>:first-child]:shrink-0" : "shrink-0",
      )}
    >
      {headerImage}
      {isBoth && <span className={cn("min-w-0", nameClasses)}>{name}</span>}
    </Link>
  );

  return isBoth ? <h1 className={cn("min-w-0", className)}>{link}</h1> : link;
};
