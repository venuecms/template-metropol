import { describe, expect, it } from "vitest";

import {
  type CandidateProfile,
  coreName,
  displayTitle,
  editDistance,
  findDuplicates,
  initialsIn,
  leadingName,
  normalizeName,
  slugBase,
} from "./duplicates";

const profile = (slug: string, ...titles: string[]): CandidateProfile => ({
  slug,
  localizedContent: titles.map((title, index) => ({
    siteId: "site",
    locale: ["en", "sv", "de"][index],
    title,
  })) as CandidateProfile["localizedContent"],
});

/** The reason the two slugs were matched on, if they were. */
const reasonFor = (profiles: CandidateProfile[], a: string, b: string) =>
  findDuplicates(profiles)
    .groups.flatMap(({ matches }) => matches)
    .find((m) => (m.a === a && m.b === b) || (m.a === b && m.b === a))?.reason;

describe("normalizeName", () => {
  it("sets aside case, accents, punctuation and ampersands", () => {
    expect(normalizeName("Lisa Ullén")).toBe("lisa ullen");
    expect(normalizeName("  Foo & Bar!! ")).toBe("foo and bar");
    expect(normalizeName("Sinéad O’Connor")).toBe("sinead oconnor");
    expect(normalizeName("Ø-Strøm")).toBe("o strom");
  });
});

describe("coreName", () => {
  it("drops billing prefixes, suffixes and bracketed notes", () => {
    expect(coreName("The Foo")).toBe("foo");
    expect(coreName("DJ Foo")).toBe("foo");
    expect(coreName("Foo Trio")).toBe("foo");
    expect(coreName("Foo (live)")).toBe("foo");
    expect(coreName("Foo & Band")).toBe("foo");
  });

  it("keeps a name that is nothing but a prefix or suffix", () => {
    expect(coreName("The Band")).toBe("the band");
  });
});

describe("editDistance", () => {
  it("counts an adjacent swap as one edit", () => {
    expect(editDistance("braxton", "brxaton", 2)).toBe(1);
  });

  it("gives up past the limit", () => {
    expect(editDistance("abcdef", "uvwxyz", 1)).toBe(2);
    expect(editDistance("a", "abcd", 1)).toBe(2);
  });
});

describe("slugBase", () => {
  it("strips the suffix the CMS adds to a taken slug", () => {
    expect(slugBase("scott-cazan-rXU")).toBe("scott-cazan");
    expect(slugBase("space-2")).toBe("space");
  });

  it("leaves a real last word alone", () => {
    expect(slugBase("the-foo-duo")).toBe("the-foo-duo");
  });

  it("gives an id-only slug no base", () => {
    expect(slugBase("cmkinonvf000pss16lg52zziq")).toBeNull();
  });
});

describe("findDuplicates", () => {
  it.each([
    ["Lisa Ullén", "lisa ullen", "same-name"],
    ["DJKoze", "DJ Koze", "spacing"],
    ["Darius Jones", "Jones Darius", "word-order"],
    ["Crysabel Riley", "Crystabel Riley", "spelling"],
    ["Anthony Braxton", "Anthony Brxaton", "spelling"],
    ["The Necks", "Necks", "variant"],
    ["Foo Trio", "Foo", "variant"],
    ["Marta Forsberg (SE)", "Marta Forsberg", "variant"],
    ["CM von Hausswolff", "Carl Michael von Hausswolff", "initials"],
    ["C.M. von Hausswolff", "Carl-Mikael von Hausswolff", "initials"],
    ["D Karlsson", "Daniel Karlsson", "initials"],
    ["D. Karlsson", "Daniel Mikael Karlsson", "initials"],
    ["Carl M Lundberg", "Carl Magnus Lundberg", "initials"],
    ["DJ Magnus Nygren", "Magnus Nygren", "variant"],
    ["Karlheinz Stockhausen", "Kartlheinz Stockhausen", "spelling"],
    ["Sten-Olaf Hellström", "Sten-Olof Hellström", "spelling"],
    ["Ekrosjävlarna", "Ekros Djävlarna", "spelling"],
    ["Crystabel Riley", "Crystabel Efemena Riley", "middle-name"],
  ])("matches %j and %j as %s", (first, second, reason) => {
    expect(
      reasonFor([profile("a", first), profile("b", second)], "a", "b"),
    ).toBe(reason);
  });

  it("matches a slug with the suffix of a taken one", () => {
    expect(
      reasonFor(
        [
          profile("scott-cazan", "Scott Cazan"),
          profile("scott-cazan-rXU", "S. Cazan"),
        ],
        "scott-cazan",
        "scott-cazan-rXU",
      ),
    ).toBe("slug");
  });

  it("compares every locale's title", () => {
    expect(
      reasonFor(
        [profile("a", "Foo", "Foo Bar"), profile("b", "Foo Bar")],
        "a",
        "b",
      ),
    ).toBe("same-name");
  });

  it.each([
    ["Pat", "Pam"],
    ["Unit 1", "Unit 2"],
    ["Darius Jones", "Pat Thomas"],
    ["Crystabel", "Crystabel Riley"],
    // A short word swapped whole is another person, not a typo.
    ["Dan Johansson", "Pär Johansson"],
    ["Johan Söderberg", "Jonas Söderberg"],
    ["Karin Johansson", "Karin Hansson"],
    ["Delete", "Delete"],
    // Initials for other first names, or another surname.
    ["CM von Hausswolff", "Carl Johan von Hausswolff"],
    ["D Karlsson", "Daniel Svensson"],
    ["Carl M Lundberg", "Erik Magnus Lundberg"],
    // Capitals throughout are shouting, not initials.
    ["AK BRUS", "Anna Karin Brus"],
  ])("leaves %j and %j apart", (first, second) => {
    expect(
      findDuplicates([profile("a", first), profile("b", second)]).groups,
    ).toEqual([]);
  });

  it("gathers a chain of matches into one group", () => {
    const { groups } = findDuplicates([
      profile("one", "Kamilya Jubran"),
      profile("two", "kamilya jubran"),
      profile("three", "Kamilya Jubrann"),
      profile("other", "Alexander Hawkins"),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].slugs).toEqual(["one", "two", "three"]);
    expect(groups[0].confidence).toBe("likely");
  });

  it("lists likely groups ahead of possible ones", () => {
    const { groups } = findDuplicates([
      profile("a1", "Aaron Typo"),
      profile("a2", "Aaron Tyop"),
      profile("z1", "Zed Same"),
      profile("z2", "zed same"),
    ]);

    expect(groups.map(({ confidence }) => confidence)).toEqual([
      "likely",
      "possible",
    ]);
    expect(groups[0].slugs).toEqual(["z1", "z2"]);
  });

  it("matches a pasted bio by the name at its head", () => {
    expect(
      reasonFor(
        [
          profile(
            "bio",
            "Kristine Scholz: Studier hos Aloy Kontarsky I Köln. Sedan 1972 verksam som pianist",
          ),
          profile("kristine-scholz", "Kristine Scholz"),
        ],
        "bio",
        "kristine-scholz",
      ),
    ).toBe("same-name");
  });

  it("matches a profile marked for deletion only by its slug", () => {
    expect(
      reasonFor(
        [profile("eva-siden", "Eva Sidén"), profile("eva-siden-yiU", "Delete")],
        "eva-siden",
        "eva-siden-yiU",
      ),
    ).toBe("slug");
  });

  it("counts a profile listed twice once", () => {
    expect(
      findDuplicates([profile("a", "Foo"), profile("a", "Foo")]).groups,
    ).toEqual([]);
  });
});

describe("combined profiles", () => {
  const roster = [
    profile("darius-jones", "Darius Jones"),
    profile("pat-thomas", "Pat Thomas"),
  ];

  it.each([
    "Darius Jones + Pat Thomas",
    "Darius Jones & Pat Thomas",
    "Darius Jones and Pat Thomas",
    "Darius Jones b2b Pat Thomas",
    "Darius Jones / Pat Thomas",
    "Darius Jones, Pat Thomas",
  ])("splits %j into the profiles it names", (title) => {
    const { combined } = findDuplicates([...roster, profile("duo", title)]);

    expect(combined).toEqual([
      {
        slug: "duo",
        parts: [
          { name: "Darius Jones", slug: "darius-jones" },
          { name: "Pat Thomas", slug: "pat-thomas" },
        ],
      },
    ]);
  });

  it("lists a profile when only one part has a profile of its own", () => {
    const { combined } = findDuplicates([
      ...roster,
      profile("trio", "Pat Thomas & Someone New"),
    ]);

    expect(combined[0].parts).toEqual([
      { name: "Pat Thomas", slug: "pat-thomas" },
      { name: "Someone New", slug: null },
    ]);
  });

  it("lists an unmatched pairing only when the joiner is unmistakable", () => {
    const { combined } = findDuplicates([
      profile("a", "Simon & Garfunkel"),
      profile("b", "Alpha + Beta"),
    ]);

    expect(combined.map(({ slug }) => slug)).toEqual(["b"]);
  });

  it("leaves a group's members in brackets unsplit", () => {
    expect(
      findDuplicates([
        ...roster,
        profile("sq", "SQ (Darius Jones & Pat Thomas)"),
      ]).combined,
    ).toEqual([]);
  });

  it("finds a part by its name without a billing word", () => {
    const { combined } = findDuplicates([
      ...roster,
      profile("duo", "Darius Jones / Pat Thomas Duo"),
    ]);

    expect(combined[0].parts[1]).toEqual({
      name: "Pat Thomas Duo",
      slug: "pat-thomas",
    });
  });

  it("does not split a name on a bare letter", () => {
    expect(findDuplicates([profile("m", "Malcolm X")]).combined).toEqual([]);
  });
});

describe("initialsIn", () => {
  it("marks single letters and short runs of capitals", () => {
    expect(initialsIn("C.M. Lundberg")).toEqual([true, true, false]);
    expect(initialsIn("CM von Hausswolff")).toEqual([true, false, false]);
    expect(initialsIn("Daniel M Karlsson")).toEqual([false, true, false]);
  });

  it("marks neither a billing word nor a title in capitals", () => {
    expect(initialsIn("DJ Koze")).toEqual([false, false]);
    expect(initialsIn("ANNA LINDAL")).toEqual([false, false]);
  });
});

describe("initials that fit several artists", () => {
  const roster = [
    profile("d", "D Karlsson"),
    profile("daniel", "Daniel Karlsson"),
    profile("david", "David Karlsson"),
  ];

  it("are listed with each, without making them one group", () => {
    const { groups } = findDuplicates(roster);

    expect(groups).toEqual([
      expect.objectContaining({
        slugs: ["d", "daniel", "david"],
        ambiguous: true,
        confidence: "possible",
      }),
    ]);
  });

  it("share one group when they are alike themselves", () => {
    const { groups } = findDuplicates([
      ...roster,
      profile("d-2", "D. Karlsson"),
    ]);
    const ambiguous = groups.filter((group) => group.ambiguous);

    expect(ambiguous).toHaveLength(1);
    expect(ambiguous[0].slugs).toEqual(["d", "daniel", "david", "d-2"]);
  });

  it("fit one artist where the first names agree", () => {
    const { groups } = findDuplicates([
      profile("cm", "CM von Hausswolff"),
      profile("carl-michael", "Carl Michael von Hausswolff"),
      profile("carl-mikael", "Carl-Mikael von Hausswolff"),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].ambiguous).toBeUndefined();
    expect(groups[0].slugs).toEqual(["cm", "carl-michael", "carl-mikael"]);
  });

  it("join the group when every artist they fit is one", () => {
    const { groups } = findDuplicates([
      ...roster.slice(0, 2),
      profile("daniel-2", "DANIEL KARLSSON"),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].slugs).toEqual(["d", "daniel", "daniel-2"]);
    expect(groups[0].ambiguous).toBeUndefined();
  });
});

describe("flagged titles", () => {
  const issuesOf = (...profiles: CandidateProfile[]) =>
    findDuplicates(profiles, "en").flagged;

  it("flags a placeholder title", () => {
    expect(issuesOf(profile("a", "Delete", "RADERA"))).toEqual([
      { slug: "a", issues: ["placeholder"] },
    ]);
  });

  it("flags a title missing in the page's locale", () => {
    expect(issuesOf(profile("a", "", "Andreas Tilliander"))).toEqual([
      { slug: "a", issues: ["blank"] },
    ]);
  });

  it("flags a bio pasted into the title", () => {
    expect(issuesOf(profile("a", "x".repeat(81)))).toEqual([
      { slug: "a", issues: ["long"] },
    ]);
  });

  it("leaves an ordinary title alone", () => {
    expect(issuesOf(profile("a", "Andreas Tilliander"))).toEqual([]);
  });
});

describe("leadingName", () => {
  it.each([
    [
      "Kristine Scholz: Studier hos Aloy Kontarsky I Köln. Sedan 1972 verksam som pianist",
      "Kristine Scholz",
    ],
    [
      "DAVE PHILLIPS - Dave Phillips re/searches and ponders existences and behaviourisms",
      "DAVE PHILLIPS",
    ],
    [
      "Linus Linblom; tenorsaxofon och flöjt, Fride Handberger; alt- och barytonsaxofon och Oskar Nilsson",
      "Linus Linblom",
    ],
  ])("reads the name at the head of %j", (title, name) => {
    expect(leadingName(title)).toBe(name);
  });

  it("reads nothing from a short title or one with no break", () => {
    expect(leadingName("Kristine Scholz: piano")).toBeNull();
    expect(leadingName("x".repeat(100))).toBeNull();
  });
});

describe("displayTitle", () => {
  it("falls back from a blank title in the locale to another", () => {
    expect(displayTitle(profile("a", "", "Andreas Tilliander"), "en")).toBe(
      "Andreas Tilliander",
    );
  });
});
