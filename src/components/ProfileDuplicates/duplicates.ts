import type { Profile } from "@venuecms/sdk-next";

/** What the analysis reads of a profile, and what the review page draws. */
export type CandidateProfile = Pick<
  Profile,
  "slug" | "image" | "localizedContent" | "tags"
>;

/**
 * Why two profiles look like the same artist, strongest first. The order is
 * the order groups are listed in, and decides a group's confidence.
 *
 * - `same-name`: identical once case, accents and punctuation are set aside
 *   ("Lisa Ullén" / "lisa ullen", "Foo & Bar" / "Foo and Bar").
 * - `slug`: one slug is the other with the suffix the CMS adds when a slug is
 *   taken ("scott-cazan" / "scott-cazan-rXU", "space" / "space-2").
 * - `spacing`: identical once spaces are taken out too ("DJKoze" / "DJ Koze").
 * - `word-order`: the same words in another order ("Jones Darius").
 * - `initials`: the same surname, with initials for the first names on one
 *   side ("CM von Hausswolff" / "Carl Michael von Hausswolff", "D Karlsson" /
 *   "Daniel Karlsson").
 * - `spelling`: a letter or two apart ("Crysabel Riley" / "Crystabel Riley").
 * - `variant`: the same once a prefix, suffix or bracketed note is dropped
 *   ("The Foo", "DJ Foo", "Foo Trio", "Foo (live)").
 * - `middle-name`: one name is the other with words added inside it
 *   ("Crystabel Riley" / "Crystabel Efemena Riley").
 */
export const REASONS = [
  "same-name",
  "slug",
  "spacing",
  "word-order",
  "initials",
  "spelling",
  "variant",
  "middle-name",
] as const;

export type Reason = (typeof REASONS)[number];

/** Reasons that are rarely wrong; the rest are worth a look, no more. */
const LIKELY: ReadonlySet<Reason> = new Set(["same-name", "slug", "spacing"]);

export type Match = { a: string; b: string; reason: Reason };

export type DuplicateGroup = {
  /** Slugs, in the order the profiles were given. */
  slugs: string[];
  /**
   * Set where initials fit several artists ("D Karlsson": Daniel, David):
   * the group is the initials and every artist they fit, who are not taken
   * to be one another.
   */
  ambiguous?: boolean;
  /**
   * Every pair that tied the group together, strongest reason first. In an
   * ambiguous group, `a` is always the profile with initials.
   */
  matches: Match[];
  confidence: "likely" | "possible";
};

export type CombinedProfile = {
  slug: string;
  /** Each name the title splits into, with the profile it matches, if any. */
  parts: { name: string; slug: string | null }[];
};

/**
 * What can be wrong with a title on its own, whatever the other profiles:
 * - `placeholder`: a word put in its place to mark the profile for removal or
 *   as a test ("Delete", "Radera", "Test");
 * - `blank`: no title in the page's locale;
 * - `long`: longer than a name runs to, usually a bio pasted into the title.
 */
export type TitleIssue = "placeholder" | "blank" | "long";

export type FlaggedProfile = { slug: string; issues: TitleIssue[] };

export type DuplicateReport = {
  groups: DuplicateGroup[];
  combined: CombinedProfile[];
  flagged: FlaggedProfile[];
};

// --- Names -----------------------------------------------------------------

/** Letters NFKD leaves whole, spelled the way a keyboard without them would. */
const FOLDS: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  đ: "d",
  ð: "d",
  ł: "l",
  þ: "th",
  ı: "i",
};

/** Lower case, accents off, punctuation to spaces, "&" read as "and". */
export const normalizeName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[ßæœøđðłþı]/g, (letter) => FOLDS[letter] ?? letter)
    .replace(/&/g, " and ")
    // Apostrophes join rather than split, so "O'Neill" stays "oneill".
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * Which of a title's words, as `normalizeName` splits it, are initials: a
 * single letter ("D Karlsson", "C.M. Lundberg"), or two or three capitals
 * ("CM von Hausswolff") in a title that is not in capitals throughout, where
 * every word would look like initials.
 */
export const initialsIn = (title: string) => {
  const words = title
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ");
  const shouting = title === title.toUpperCase();

  return words.map(
    (word) =>
      /^\p{L}$/u.test(word) ||
      (!shouting &&
        /^\p{Lu}{2,3}$/u.test(word) &&
        !BILLING_WORDS.has(word.toLowerCase())),
  );
};

/**
 * Titles that are not a name but a note to whoever tidies the roster. Left out
 * of the name comparisons, where every "Delete" would match every other.
 */
const PLACEHOLDERS = new Set([
  "delete",
  "deleted",
  "remove",
  "radera",
  "raderas",
  "ta bort",
  "slet",
  "loschen",
  "test",
  "untitled",
  "tba",
  "tbd",
]);

export const isPlaceholder = (title: string) =>
  PLACEHOLDERS.has(normalizeName(title));

/** Longer than this and a title is reported as `long`. */
const LONG_TITLE = 80;

/**
 * The name at the head of a long title, where a bio was pasted in after it
 * ("Kristine Scholz: Studier hos…", "DAVE PHILLIPS - Dave Phillips re/searches…"):
 * whatever comes before the first colon, semicolon or spaced dash, if that is
 * short enough to be a name. Null for a title that is not long, or that opens
 * with no such break.
 */
export const leadingName = (title: string) => {
  if (title.length <= LONG_TITLE) return null;

  const name = title.match(/^(.{2,60}?)\s*(?::|;|\s[-–—]\s)/)?.[1]?.trim();
  return name && normalizeName(name).length ? name : null;
};

const PREFIXES = ["the", "dj", "mc", "dr", "mr", "ms", "mrs", "sir", "lady"];

const SUFFIXES = [
  "band",
  "trio",
  "quartet",
  "quintet",
  "sextet",
  "septet",
  "octet",
  "duo",
  "ensemble",
  "orchestra",
  "orkester",
  "orkestra",
  "group",
  "collective",
  "project",
  "live",
  "dj",
  "djs",
  "dj set",
  "live set",
  "and band",
  "and friends",
  "and the band",
];

const BILLING_WORDS = new Set([...PREFIXES, ...SUFFIXES]);

const PREFIX_PATTERN = new RegExp(`^(?:(?:${PREFIXES.join("|")}) )+`);
const SUFFIX_PATTERN = new RegExp(
  `(?: (?:${[...SUFFIXES].sort((a, b) => b.length - a.length).join("|")}))+$`,
);

/**
 * The name without what tells one billing of an artist from another: a note in
 * brackets, and the prefixes and suffixes above. Left whole when that would
 * leave nothing, or only one of those words ("The Band").
 */
export const coreName = (name: string) => {
  const bare = normalizeName(name.replace(/\([^)]*\)|\[[^\]]*\]/g, " "));
  const core = bare.replace(PREFIX_PATTERN, "").replace(SUFFIX_PATTERN, "");

  return core.length && !BILLING_WORDS.has(core) ? core : bare;
};

/**
 * Damerau–Levenshtein distance (adjacent swaps count as one), or `max + 1` as
 * soon as it is certain to be over `max`, which is most pairs and is what keeps
 * comparing every profile with every other cheap.
 */
export const editDistance = (a: string, b: string, max: number) => {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  if (a === b) return 0;

  const width = b.length + 1;
  if (rows[0].length < width) {
    rows = [0, 1, 2].map(() => new Int32Array(width * 2));
  }
  let [before, previous, current] = rows;
  for (let j = 0; j < width; j++) previous[j] = j;

  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    let rowMin = i;

    for (let j = 1; j < width; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, before[j - 2] + 1);
      }
      current[j] = value;
      if (value < rowMin) rowMin = value;
    }

    if (rowMin > max) return max + 1;
    [before, previous, current] = [previous, current, before];
  }

  return previous[b.length];
};

/** Rows reused across calls, so the thousands of comparisons allocate once. */
let rows = [0, 1, 2].map(() => new Int32Array(64));

/**
 * Typos allowed for a name of this many letters: none under five, where one
 * letter turns most names into another real one ("Pat" / "Pam"), then one,
 * and two from twelve.
 */
const allowedTypos = (length: number) => (length < 5 ? 0 : length < 12 ? 1 : 2);

/**
 * Typos allowed in one word of a name: none under four letters, one, and two
 * from ten. Held per word as well as over the whole name, so a short first
 * name cannot be swapped for another outright ("Dan" / "Pär Johansson",
 * "Johan" / "Jonas Söderberg").
 */
const allowedWordTypos = (length: number) =>
  length < 4 ? 0 : length < 10 ? 1 : 2;

/**
 * Whether two names are a typo or two apart. Names with as many words are
 * held word by word; others, which spacing may have split or joined
 * ("Ekrosjävlarna" / "Ekros Djävlarna"), as one string.
 */
const isSpellingMatch = (a: PreparedName, b: PreparedName) => {
  const typos = allowedTypos(Math.min(a.compact.length, b.compact.length));
  if (!typos || a.numbers !== b.numbers) return false;

  if (a.words.length !== b.words.length) {
    return editDistance(a.compact, b.compact, typos) <= typos;
  }

  let total = 0;
  for (let index = 0; index < a.words.length; index++) {
    const [x, y] = [a.words[index], b.words[index]];
    const allowed = allowedWordTypos(Math.min(x.length, y.length));
    const distance = editDistance(x, y, allowed);
    if (distance > allowed) return false;
    total += distance;
    if (total > typos) return false;
  }
  return total > 0;
};

/**
 * Numbers set apart names that are otherwise alike ("Unit 1" / "Unit 2"), so
 * names whose numbers differ are never a spelling match.
 */
const numbersOf = (name: string) => (name.match(/\d+/g) ?? []).join(" ");

/**
 * One name is the other with words added inside, keeping its first and last
 * ("Crystabel Riley" / "Crystabel Efemena Riley"). Two words at least, so a
 * single first name does not match everyone who shares it.
 */
const isMiddleNameVariant = (short: string[], long: string[]) => {
  if (short.length < 2 || long.length <= short.length) return false;
  if (short[0] !== long[0] || short.at(-1) !== long.at(-1)) return false;

  let index = 0;
  for (const word of long) {
    if (word === short[index]) index++;
  }
  return index === short.length;
};

/** Words that belong to the surname after them ("von Hausswolff"). */
const PARTICLES = new Set([
  "af",
  "da",
  "de",
  "del",
  "della",
  "den",
  "der",
  "di",
  "du",
  "la",
  "le",
  "ten",
  "ter",
  "van",
  "von",
  "zu",
]);

/**
 * A name as first names and surname, each first name as the letters it
 * stands for: an initial as each of its letters ("cm" as c, m), a full name
 * as its first letter, carrying the name.
 */
const splitName = ({ words, initials }: PreparedName) => {
  let start = words.length - 1;
  while (start > 1 && PARTICLES.has(words[start - 1])) start--;

  return {
    surname: words.slice(start).join(" "),
    given: words
      .slice(0, start)
      .flatMap((word, index): { letter: string; word: string | null }[] =>
        initials[index]
          ? [...word].map((letter) => ({ letter, word: null }))
          : [{ letter: word[0], word }],
      ),
  };
};

/**
 * Whether `short` gives as initials the first names `long` spells out, with
 * the same surname: letter for letter ("CM" / "Carl Michael"), any first name
 * both spell out the same, or a lone initial for the first of several ("D" /
 * "Daniel Mikael").
 */
const isInitialsOf = (short: PreparedName, long: PreparedName) => {
  if (!short.initials.some(Boolean)) return false;

  const a = splitName(short);
  const b = splitName(long);
  if (!a.given.length || !b.given.some(({ word }) => word)) return false;
  if (a.surname !== b.surname || a.surname.length < 2) return false;

  if (a.given.length === 1 && !a.given[0].word) {
    return a.given[0].letter === b.given[0].letter;
  }
  if (a.given.length !== b.given.length) return false;

  let expanded = false;
  for (let index = 0; index < a.given.length; index++) {
    const [x, y] = [a.given[index], b.given[index]];
    if (x.letter !== y.letter) return false;
    if (x.word && y.word && x.word !== y.word) return false;
    if (!x.word && y.word) expanded = true;
  }
  return expanded;
};

/**
 * What a profile's first name says of whose it is: the letters of its first
 * names and the first of them spelled out ("cm carl" for "Carl Michael" and
 * "Carl-Mikael" alike). Profiles initials fit are one artist when this is the
 * same for each, so "D Karlsson" fitting Daniel and David is not.
 */
const givenKey = ({ names }: Prepared) => {
  const name = names[0];
  if (!name) return "";

  const { given } = splitName(name);
  return `${given.map(({ letter }) => letter).join("")} ${given.find(({ word }) => word)?.word ?? ""}`;
};

/**
 * Which of two profiles goes by initials the other spells out: 0 for `x`, 1
 * for `y`, null for neither.
 */
const initialsSide = (x: Prepared, y: Prepared): 0 | 1 | null => {
  for (const a of x.names) {
    for (const b of y.names) {
      if (isInitialsOf(a, b)) return 0;
      if (isInitialsOf(b, a)) return 1;
    }
  }
  return null;
};

// --- Slugs -----------------------------------------------------------------

/**
 * The slug without the suffix the CMS adds when one is taken: a number
 * ("-2"), or three letters and digits with a capital or a digit among them
 * ("-rXU"), so a real last word ("-the", "-duo") is left alone. A slug that is
 * nothing but an id has no base.
 */
export const slugBase = (slug: string) => {
  if (/^c[a-z0-9]{20,}$/.test(slug)) return null;

  const match = slug.match(/^(.+)-(\d+|[A-Za-z0-9]{3})$/);
  if (!match) return slug.toLowerCase();

  const [, base, suffix] = match;
  return /^\d+$/.test(suffix) || /[A-Z0-9]/.test(suffix)
    ? base.toLowerCase()
    : slug.toLowerCase();
};

// --- Combined profiles -----------------------------------------------------

/**
 * What joins two artists on one bill. Matched on the title as written, before
 * punctuation is dropped, since "+" and "/" are punctuation.
 */
const JOINERS =
  /\s+(?:b2b|vs\.?|versus|feat\.?|ft\.?|featuring|meets|with|w\/|x|and|og|und|och|y)\s+|\s*(?:\+|&|\/|,)\s*/i;

/**
 * Joiners that say "two acts" plainly enough to list the profile even when
 * neither half has a profile of its own. "and", "&", "," and "with" are left
 * out: too many single acts have one in their name ("Simon & Garfunkel").
 */
const STRONG_JOINER = /\s+(?:b2b|vs\.?|versus|feat\.?|ft\.?|featuring)\s+|\+/i;

/**
 * The names a title bills together. A note in brackets is set aside first:
 * there it lists a group's members ("SQ (Thomas Bjelkeborn & Paul Pignon)"),
 * which is not two acts sharing a profile.
 */
const splitCombined = (title: string) =>
  title
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .split(JOINERS)
    .map((part) => part.trim())
    .filter((part) => normalizeName(part).length > 0);

// --- Analysis --------------------------------------------------------------

/** Every title a profile goes by, across its locales, without repeats. */
export const titlesOf = (profile: CandidateProfile) => [
  ...new Set(
    (profile.localizedContent ?? [])
      .map(({ title }) => title?.trim())
      .filter((title): title is string => Boolean(title)),
  ),
];

type PreparedName = {
  normal: string;
  /** Per word, whether it is initials; see `initialsIn`. */
  initials: boolean[];
  compact: string;
  sorted: string;
  core: string;
  words: string[];
  numbers: string;
};

type Prepared = {
  slug: string;
  slugBase: string | null;
  names: PreparedName[];
};

const prepare = (profile: CandidateProfile): Prepared => ({
  slug: profile.slug,
  slugBase: slugBase(profile.slug),
  // One entry per distinct name: most profiles carry the same title in
  // every locale, and comparing it twice finds nothing new.
  names: [
    ...new Map(
      titlesOf(profile)
        .filter((title) => !isPlaceholder(title))
        // A long title is compared by the name at its head, or not at all:
        // as a whole it is a bio, and matches nothing.
        .flatMap((title) =>
          title.length > LONG_TITLE ? (leadingName(title) ?? []) : [title],
        )
        .map((title) => {
          const normal = normalizeName(title);
          const words = normal.split(" ");
          const initials = initialsIn(title);
          return [
            normal,
            {
              normal,
              // Read off the title as written, which has the capitals; none
              // if its words fall out differently from the normal name's.
              initials:
                initials.length === words.length
                  ? initials
                  : words.map(() => false),
              compact: words.join(""),
              sorted: [...words].sort().join(" "),
              core: coreName(title),
              words,
              numbers: numbersOf(normal),
            },
          ] as const;
        })
        .filter(([normal]) => normal.length > 0),
    ).values(),
  ],
});

/** Words too common to say two names are alike on their own. */
const COMMON_WORDS = new Set([...BILLING_WORDS, "and", "och", "og", "und"]);

/**
 * Keys two profiles must share one of to be compared at all, so a roster of
 * thousands is not compared pair by pair. Every match shares one: a name's
 * words (same name, word order, prefix and suffix, middle name, and most
 * typos), its first and last three letters (spacing, and a typo in a
 * one-word name), and the slug's base.
 */
const blockingKeys = ({ slugBase, names }: Prepared) => {
  const keys = new Set<string>();
  if (slugBase) keys.add(`s:${slugBase}`);
  for (const { compact, words } of names) {
    keys.add(`<${compact.slice(0, 3)}`);
    keys.add(`>${compact.slice(-3)}`);
    for (const word of words) {
      if (word.length >= 3 && !COMMON_WORDS.has(word)) keys.add(`w:${word}`);
    }
  }
  return keys;
};

/** The strongest reason two prepared profiles look like one, if any. */
const compare = (x: Prepared, y: Prepared): Reason | null => {
  let best: number = REASONS.length;
  const consider = (reason: Reason) => {
    best = Math.min(best, REASONS.indexOf(reason));
  };

  if (x.slugBase && y.slugBase && x.slugBase === y.slugBase) {
    consider("slug");
  }

  for (const a of x.names) {
    for (const b of y.names) {
      if (a.normal === b.normal) {
        consider("same-name");
        continue;
      }
      if (a.compact === b.compact) {
        consider("spacing");
        continue;
      }
      if (a.words.length > 1 && a.sorted === b.sorted) {
        consider("word-order");
        continue;
      }
      if (isInitialsOf(a, b) || isInitialsOf(b, a)) {
        consider("initials");
        continue;
      }

      // Ahead of spelling, which a short prefix or a note in brackets would
      // also pass ("Marta Forsberg (SE)"), and which says less about why.
      if (a.core.length >= 3 && a.core === b.core) {
        consider("variant");
        continue;
      }
      if (isSpellingMatch(a, b)) {
        consider("spelling");
        continue;
      }
      const [short, long] =
        a.words.length <= b.words.length
          ? [a.words, b.words]
          : [b.words, a.words];
      if (isMiddleNameVariant(short, long)) {
        consider("middle-name");
      }
    }
  }

  return best < REASONS.length ? REASONS[best] : null;
};

/**
 * Profiles that may be the same artist entered twice, grouped, and profiles
 * that look like two artists billed together, for someone to put right by
 * hand. Every profile is compared with every other; a group is every profile
 * linked to another by any match, so "Foo", "foo" and "Fooo" come out as one
 * group rather than three pairs.
 *
 * Groups come strongest first: those tied by a likely match (same name, slug
 * or spacing) ahead of those tied only by a possible one, then by name.
 */
export const findDuplicates = (
  profiles: CandidateProfile[],
  locale?: string,
): DuplicateReport => {
  const unique = [
    ...new Map(profiles.map((profile) => [profile.slug, profile])).values(),
  ];
  const prepared = unique.map(prepare);

  // Union–find over profile indexes.
  const parent = prepared.map((_, index) => index);
  const root = (index: number): number =>
    parent[index] === index ? index : (parent[index] = root(parent[index]));

  const blocks = new Map<string, number[]>();
  prepared.forEach((profile, index) => {
    for (const key of blockingKeys(profile)) {
      const block = blocks.get(key);
      if (block) block.push(index);
      else blocks.set(key, [index]);
    }
  });

  // Each pair once, however many keys it shares, as i * n + j with i < j.
  const pairs = new Set<number>();
  for (const block of blocks.values()) {
    for (let x = 0; x < block.length; x++) {
      for (let y = x + 1; y < block.length; y++) {
        pairs.add(block[x] * prepared.length + block[y]);
      }
    }
  }

  const matches: Match[] = [];
  // Initials, by the profile that has them, to the profiles they fit: held
  // back until every other match is in, to tell whether they fit one artist
  // or several.
  const fits = new Map<number, number[]>();

  for (const pair of [...pairs].sort((p, q) => p - q)) {
    const i = Math.floor(pair / prepared.length);
    const j = pair % prepared.length;
    const reason = compare(prepared[i], prepared[j]);
    if (!reason) continue;

    if (reason === "initials") {
      const [short, long] =
        initialsSide(prepared[i], prepared[j]) === 0 ? [i, j] : [j, i];
      fits.set(short, [...(fits.get(short) ?? []), long]);
      continue;
    }

    matches.push({ a: prepared[i].slug, b: prepared[j].slug, reason });
    parent[root(j)] = root(i);
  }

  // Initials that fit one artist (however many profiles that artist has,
  // matched already or alike in first name) join that artist's group.
  // Initials that fit several make a group of their own, so "D Karlsson"
  // does not make Daniel and David one person. That group is shared by
  // initials already matched to each other ("CM von Hausswolff" twice).
  const unsettled: { short: number; matches: Match[] }[] = [];
  for (const [short, longs] of fits) {
    const pairsOf = longs.map((long) => ({
      a: prepared[short].slug,
      b: prepared[long].slug,
      reason: "initials" as const,
    }));

    const oneArtist =
      new Set(longs.map(root)).size === 1 ||
      new Set(longs.map((long) => givenKey(prepared[long]))).size === 1;

    if (oneArtist) {
      matches.push(...pairsOf);
      for (const long of longs) parent[root(long)] = root(short);
      continue;
    }

    unsettled.push({ short, matches: pairsOf });
  }

  // Keyed once every group is settled, so initials matched to each other
  // share a group however their matches came in.
  const ambiguous = new Map<number, Match[]>();
  for (const { short, matches: pairsOf } of unsettled) {
    ambiguous.set(root(short), [
      ...(ambiguous.get(root(short)) ?? []),
      ...pairsOf,
    ]);
  }

  const indexOf = new Map(prepared.map(({ slug }, index) => [slug, index]));
  const byRoot = new Map<number, DuplicateGroup>();
  for (const match of matches) {
    const key = root(indexOf.get(match.a)!);
    const group = byRoot.get(key) ?? {
      slugs: [],
      matches: [],
      confidence: "possible" as const,
    };
    group.matches.push(match);
    if (LIKELY.has(match.reason)) group.confidence = "likely";
    byRoot.set(key, group);
  }

  const titleOf = (slug: string) =>
    displayTitle(unique[indexOf.get(slug)!], locale);

  const ambiguousGroups = [...ambiguous.values()].map(
    (matches): DuplicateGroup => ({
      slugs: [],
      matches,
      confidence: "possible",
      ambiguous: true,
    }),
  );

  const groups = [...byRoot.values(), ...ambiguousGroups].map((group) => {
    const slugs = new Set(group.matches.flatMap(({ a, b }) => [a, b]));
    return {
      ...group,
      slugs: unique.map(({ slug }) => slug).filter((slug) => slugs.has(slug)),
      matches: group.matches.sort(
        (m, n) => REASONS.indexOf(m.reason) - REASONS.indexOf(n.reason),
      ),
    };
  });

  groups.sort(
    (g, h) =>
      Number(g.confidence === "possible") -
        Number(h.confidence === "possible") ||
      titleOf(g.slugs[0]).localeCompare(titleOf(h.slugs[0])),
  );

  return {
    groups,
    combined: findCombined(unique, prepared, locale),
    flagged: findFlagged(unique, locale),
  };
};

/** Profiles whose title is wrong on its own; see `TitleIssue`. */
const findFlagged = (
  profiles: CandidateProfile[],
  locale?: string,
): FlaggedProfile[] =>
  profiles.flatMap((profile) => {
    const titles = titlesOf(profile);
    const issues: TitleIssue[] = [];

    if (titles.some(isPlaceholder)) issues.push("placeholder");
    if (
      !titles.length ||
      (locale &&
        !profile.localizedContent
          ?.find((content) => content.locale === locale)
          ?.title?.trim())
    ) {
      issues.push("blank");
    }
    if (titles.some((title) => title.length > LONG_TITLE)) issues.push("long");

    return issues.length ? [{ slug: profile.slug, issues }] : [];
  });

/**
 * Profiles whose title reads as several artists ("A + B", "A b2b B", "A & B"),
 * with each part matched to a profile of its own where one exists. Listed when
 * a part has a profile, or when the joiner leaves no doubt (`STRONG_JOINER`).
 */
const findCombined = (
  profiles: CandidateProfile[],
  prepared: Prepared[],
  locale?: string,
): CombinedProfile[] => {
  // Exact and spacing-blind lookups; parts are short, so typos are left out.
  const byName = new Map<string, string>();
  for (const { slug, names } of prepared) {
    for (const { normal, compact } of names) {
      if (!byName.has(normal)) byName.set(normal, slug);
      if (!byName.has(compact)) byName.set(compact, slug);
    }
  }

  return profiles.flatMap((profile): CombinedProfile[] => {
    const title = displayTitle(profile, locale);
    // A bio pasted into the title splits into dozens of "names"; it is
    // reported as a long title instead.
    if (title.length > LONG_TITLE) return [];
    const parts = splitCombined(title);
    if (parts.length < 2) return [];

    const matched = parts.map((part) => {
      const normal = normalizeName(part);
      // As written, without spaces, then without billing words, so
      // "Katt Hernandez Duo" finds "Katt Hernandez".
      const slug =
        byName.get(normal) ??
        byName.get(normal.replace(/ /g, "")) ??
        byName.get(coreName(part)) ??
        null;
      return {
        name: part,
        slug: slug === profile.slug ? null : slug,
      };
    });

    if (!matched.some(({ slug }) => slug) && !STRONG_JOINER.test(title)) {
      return [];
    }

    return [{ slug: profile.slug, parts: matched }];
  });
};

/** The title the review page shows: the locale's, else any, else the slug. */
export const displayTitle = (profile: CandidateProfile, locale?: string) =>
  profile.localizedContent
    ?.find((content) => content.locale === locale)
    ?.title?.trim() ||
  titlesOf(profile)[0] ||
  profile.slug;
