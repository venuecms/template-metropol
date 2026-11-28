import { getProfiles } from "@venuecms/sdk-next";
import { connection } from "next/server";
import { Suspense } from "react";

import { Link } from "@/lib/i18n";

import { VenueImage } from "@/components/VenueImage";
import { FullWidthLayout } from "@/components/layout";
import { Skeleton } from "@/components/ui/Input/Skeleton";
import { ErrorBoundary } from "@/components/utils/ErrorBoundary";

import {
  type CandidateProfile,
  type CombinedProfile,
  type DuplicateGroup,
  type FlaggedProfile,
  type Reason,
  type TitleIssue,
  displayTitle,
  findDuplicates,
  leadingName,
  titlesOf,
} from "./duplicates";

export { findDuplicates } from "./duplicates";

/** Records per request; the API's maximum. */
const PAGE_SIZE = 100;

/** Pages read at most, so a runaway roster stops at 20,000 profiles. */
const MAX_PAGES = 200;

/**
 * Every profile on the site. The API counts pages from 0 and only sometimes
 * returns a count: with one, the remaining pages are read together; without,
 * one at a time until a short page says there are no more.
 */
const allProfiles = async (): Promise<{
  profiles: CandidateProfile[];
  truncated: boolean;
}> => {
  const first = await getProfiles({ page: 0, limit: PAGE_SIZE });
  if (first.error) throw first.error;

  const records = [...(first.data?.records ?? [])];
  const count = first.data?.count;

  if (count) {
    const pages = Math.min(Math.ceil(count / PAGE_SIZE), MAX_PAGES);
    const rest = await Promise.all(
      Array.from({ length: Math.max(pages - 1, 0) }, (_, index) =>
        getProfiles({ page: index + 1, limit: PAGE_SIZE }),
      ),
    );
    records.push(...rest.flatMap(({ data }) => data?.records ?? []));

    return { profiles: records, truncated: count > pages * PAGE_SIZE };
  }

  let last = records.length;
  let page = 1;
  while (last === PAGE_SIZE && page < MAX_PAGES) {
    const { data } = await getProfiles({ page, limit: PAGE_SIZE });
    const next = data?.records ?? [];
    records.push(...next);
    last = next.length;
    page++;
  }

  return { profiles: records, truncated: last === PAGE_SIZE };
};

const REASON_LABELS: Record<Reason, string> = {
  "same-name": "Same name",
  slug: "Slug suffix",
  spacing: "Spacing",
  "word-order": "Word order",
  initials: "Initials",
  spelling: "Spelling",
  variant: "Prefix / suffix / brackets",
  "middle-name": "Middle name",
};

const REASON_HINTS: Record<Reason, string> = {
  "same-name": "Identical once case, accents and punctuation are ignored",
  slug: "One slug is the other with the suffix added when a slug is taken",
  spacing: "Identical once spaces are ignored",
  "word-order": "The same words in a different order",
  initials: "The same surname, with initials for the first names on one side",
  spelling: "One or two letters apart",
  variant:
    "The same once The, DJ, Trio, Band, a note in brackets like (live) or (SE), etc. are dropped",
  "middle-name": "One name is the other with extra words in the middle",
};

const ISSUE_LABELS: Record<TitleIssue, string> = {
  placeholder: "Marked for removal",
  blank: "No title in this language",
  long: "Title reads like a bio",
};

/**
 * A review page for the site's artist profiles: groups that may be one artist
 * entered more than once, and profiles that bill several artists together,
 * each linked to its public page so it can be checked, then found by name in
 * the admin to merge or rename. Not linked to the admin itself: it addresses
 * profiles by an id the public API does not return.
 *
 * Reads the whole roster on every request, so it opts out of the prerender
 * and sits inside a Suspense boundary of its own.
 */
export function ProfileDuplicates({ locale }: { locale: string }) {
  return (
    <ErrorBoundary
      fallback={
        <FullWidthLayout>
          <p className="text-sm text-secondary">
            Unable to load artists. Please try refreshing the page.
          </p>
        </FullWidthLayout>
      }
    >
      <Suspense
        fallback={
          <FullWidthLayout>
            <Skeleton className="w-64" />
            <Skeleton className="w-96" />
            <Skeleton className="w-96" />
          </FullWidthLayout>
        }
      >
        <ProfileDuplicatesContent locale={locale} />
      </Suspense>
    </ErrorBoundary>
  );
}

async function ProfileDuplicatesContent({ locale }: { locale: string }) {
  await connection();

  const { profiles, truncated } = await allProfiles();
  const { groups, combined, flagged } = findDuplicates(profiles, locale);
  const bySlug = new Map(profiles.map((profile) => [profile.slug, profile]));

  const likely = groups.filter(({ confidence }) => confidence === "likely");
  const possible = groups.filter(({ confidence }) => confidence === "possible");

  return (
    <FullWidthLayout className="gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-sm text-primary">Possible duplicate artists</h1>
        <p className="max-w-2xl text-xs text-secondary">
          {profiles.length} profiles checked. These are suggestions from
          comparing names and slugs, not certainties: open each profile, and
          merge or rename in the CMS where they really are the same artist.
          {truncated
            ? ` Only the first ${profiles.length} profiles were checked.`
            : null}
        </p>
      </header>

      <Section
        title="Likely duplicates"
        description="Same name once case, accents, punctuation or spacing are ignored, or a slug with the suffix the CMS adds when one is taken."
        empty="No likely duplicates found."
      >
        {likely.map((group) => (
          <GroupCard
            key={group.slugs.join()}
            group={group}
            bySlug={bySlug}
            locale={locale}
          />
        ))}
      </Section>

      <Section
        title="Possible duplicates"
        description="Close spellings, reordered names, initials (CM / Carl Michael), prefixes, suffixes and notes in brackets (The, DJ, Trio, (live), (SE)), or a middle name added. More of these will be different artists."
        empty="No possible duplicates found."
      >
        {possible.map((group) => (
          <GroupCard
            key={group.slugs.join()}
            group={group}
            bySlug={bySlug}
            locale={locale}
          />
        ))}
      </Section>

      <Section
        title="Combined profiles"
        description="Profiles whose name reads as several artists billed together (A + B, A & B, A b2b B). Parts with a profile of their own are linked."
        empty="No combined profiles found."
      >
        {combined.map((entry) => (
          <CombinedCard
            key={entry.slug}
            entry={entry}
            bySlug={bySlug}
            locale={locale}
          />
        ))}
      </Section>

      <Section
        title="Titles to fix"
        description="Titles marked for removal (Delete, Radera, Test), missing in this language, or long enough to be a bio pasted in. Where a bio starts with a name, that name is also matched against other profiles above."
        empty="No titles to fix."
      >
        {flagged.map((entry) => (
          <FlaggedCard
            key={entry.slug}
            entry={entry}
            bySlug={bySlug}
            locale={locale}
          />
        ))}
      </Section>
    </FullWidthLayout>
  );
}

const Section = ({
  title,
  description,
  empty,
  children,
}: {
  title: string;
  description: string;
  empty: string;
  children: React.ReactNode[];
}) => (
  <section className="flex flex-col gap-4">
    <div className="flex flex-col gap-1">
      <h2 className="text-sm text-primary">
        {title} <span className="text-secondary">({children.length})</span>
      </h2>
      <p className="max-w-2xl text-xs text-secondary">{description}</p>
    </div>
    {children.length ? (
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</ul>
    ) : (
      <p className="text-xs text-secondary">{empty}</p>
    )}
  </section>
);

const GroupCard = ({
  group,
  bySlug,
  locale,
}: {
  group: DuplicateGroup;
  bySlug: Map<string, CandidateProfile>;
  locale: string;
}) => {
  const title = (slug: string) => {
    const profile = bySlug.get(slug);
    return profile ? displayTitle(profile, locale) : slug;
  };

  return (
    <li className="flex flex-col gap-4 border border-muted p-4">
      <div className="flex flex-col gap-3">
        {group.slugs.map((slug) => (
          <ProfileRow
            key={slug}
            profile={bySlug.get(slug)}
            slug={slug}
            locale={locale}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-1 border-t border-muted pt-3 text-xs text-secondary">
        {group.ambiguous ? (
          <li>
            {[...new Set(group.matches.map(({ a }) => title(a)))].join(", ")}{" "}
            could be any of these artists, who do not look like each other.
          </li>
        ) : null}
        {group.matches.map(({ a, b, reason }) => (
          <li key={`${a}|${b}`} title={REASON_HINTS[reason]}>
            <span className="text-primary">{REASON_LABELS[reason]}</span>:{" "}
            {title(a)} ↔ {title(b)}
          </li>
        ))}
      </ul>
    </li>
  );
};

const CombinedCard = ({
  entry,
  bySlug,
  locale,
}: {
  entry: CombinedProfile;
  bySlug: Map<string, CandidateProfile>;
  locale: string;
}) => (
  <li className="flex flex-col gap-4 border border-muted p-4">
    <ProfileRow
      profile={bySlug.get(entry.slug)}
      slug={entry.slug}
      locale={locale}
    />
    <ul className="flex flex-col gap-1 border-t border-muted pt-3 text-xs text-secondary">
      {entry.parts.map(({ name, slug }, index) => (
        <li key={index}>
          {slug ? (
            <>
              <span className="text-primary">Has a profile</span>:{" "}
              <Link
                href={`/artists/${slug}`}
                target="_blank"
                className="underline hover:brightness-150"
              >
                {name}
              </Link>{" "}
              <span className="opacity-70">/{slug}</span>
            </>
          ) : (
            <>
              <span className="text-primary">No profile</span>: {name}
            </>
          )}
        </li>
      ))}
    </ul>
  </li>
);

const FlaggedCard = ({
  entry,
  bySlug,
  locale,
}: {
  entry: FlaggedProfile;
  bySlug: Map<string, CandidateProfile>;
  locale: string;
}) => {
  const profile = bySlug.get(entry.slug);
  const name = profile
    ? titlesOf(profile).map(leadingName).find(Boolean)
    : null;

  return (
    <li className="flex flex-col gap-4 border border-muted p-4">
      <ProfileRow profile={profile} slug={entry.slug} locale={locale} />
      <ul className="flex flex-col gap-1 border-t border-muted pt-3 text-xs text-secondary">
        {entry.issues.map((issue) => (
          <li key={issue}>
            <span className="text-primary">{ISSUE_LABELS[issue]}</span>
            {issue === "blank" ? ` (${locale})` : null}
            {issue === "long" && name ? <>: the name may be {name}</> : null}
          </li>
        ))}
      </ul>
    </li>
  );
};

/** A small image, the title linking to the public page, the slug and tags. */
const ProfileRow = ({
  profile,
  slug,
  locale,
}: {
  profile?: CandidateProfile;
  slug: string;
  locale: string;
}) => {
  const tags = (profile?.tags ?? [])
    .map(({ tag }) => tag?.title)
    .filter(Boolean);
  const title = profile ? displayTitle(profile, locale) : slug;
  const otherTitles = profile
    ? titlesOf(profile).filter((other) => other !== title)
    : [];

  return (
    <div className="flex items-start gap-3">
      <div className="w-12 shrink-0">
        {profile?.image ? (
          <VenueImage
            image={profile.image}
            aspect="square"
            withCredit={false}
          />
        ) : (
          <div className="aspect-square w-full bg-muted" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 text-xs">
        <Link
          href={`/artists/${slug}`}
          target="_blank"
          // Clamped, since some titles are whole bios; the full text is in
          // the tooltip.
          title={title}
          className="line-clamp-2 text-sm text-primary hover:brightness-150"
        >
          {title}
        </Link>
        {otherTitles.length ? (
          <span
            title={otherTitles.join(", ")}
            className="line-clamp-2 text-secondary"
          >
            Also titled: {otherTitles.join(", ")}
          </span>
        ) : null}
        <span className="break-all text-secondary opacity-70">/{slug}</span>
        {tags.length ? (
          <span className="text-secondary">Tags: {tags.join(", ")}</span>
        ) : null}
        {profile && !profile.image ? (
          <span className="text-secondary opacity-70">No image</span>
        ) : null}
      </div>
    </div>
  );
};
