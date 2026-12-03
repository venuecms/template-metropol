import { describe, expect, it } from "vitest";

import { buildTextCaseCss } from "./textCase";

const HEADINGS = "h1, h2, h3, h4, h5, h6";
const CONTROLS = "input, textarea, select, button { text-transform: inherit; }";

describe("buildTextCaseCss", () => {
  // A site that never saved the settings gets the schema default: as typed.
  it("adds nothing when nothing is set", () => {
    expect(buildTextCaseCss({})).toBeNull();
  });

  it.each([
    ["uppercase", "paragraphs", "p { text-transform: uppercase; }"],
    ["lowercase", "paragraphs", "p { text-transform: lowercase; }"],
    ["uppercase", "all", `body { text-transform: uppercase; }\n${CONTROLS}`],
    ["lowercase", "all", `body { text-transform: lowercase; }\n${CONTROLS}`],
    // Spelled out even though it changes nothing by default, so text that a
    // theme or browser default would otherwise recase stays as typed.
    ["none", "all", `body { text-transform: none; }\n${CONTROLS}`],
  ])("sets %s on %s", (textCase, textCaseScope, css) => {
    expect(buildTextCaseCss({ textCase, textCaseScope })).toBe(css);
  });

  // Browsers and Tailwind's preflight set form controls to \`none\`, so "All"
  // has to reach them by name — the email signup's field and button, say.
  it("has form controls follow the case under All, not under Paragraphs", () => {
    expect(
      buildTextCaseCss({ textCase: "uppercase", textCaseScope: "all" }),
    ).toContain(CONTROLS);
    expect(
      buildTextCaseCss({ textCase: "uppercase", textCaseScope: "paragraphs" }),
    ).not.toContain("button");
  });

  it("adds nothing for text as typed on paragraphs", () => {
    expect(
      buildTextCaseCss({ textCase: "none", textCaseScope: "paragraphs" }),
    ).toBeNull();
  });

  it("falls back to the defaults for values it doesn't know", () => {
    expect(
      buildTextCaseCss({ textCase: "title", textCaseScope: "some" }),
    ).toBeNull();
  });

  // The settings form shows enum values as they are, so the schema offers
  // these readable names.
  it.each([
    ["As typed", "All", `body { text-transform: none; }\n${CONTROLS}`],
    ["UPPERCASE", "Paragraphs", "p { text-transform: uppercase; }"],
    ["lowercase", "All", `body { text-transform: lowercase; }\n${CONTROLS}`],
  ])("reads %s on %s as the schema offers them", (textCase, scope, css) => {
    expect(buildTextCaseCss({ textCase, textCaseScope: scope })).toBe(css);
  });

  it("reads the heading case as the schema offers it", () => {
    expect(
      buildTextCaseCss({ textCase: "As typed", headingCase: "UPPERCASE" }),
    ).toBe("h1, h2, h3, h4, h5, h6 { text-transform: uppercase; }");
  });

  describe("headings", () => {
    it("sets the heading case alongside the text case", () => {
      expect(
        buildTextCaseCss({ textCase: "none", headingCase: "uppercase" }),
      ).toBe(`${HEADINGS} { text-transform: uppercase; }`);
    });

    // How a site keeps its headings as typed with everything else in capitals.
    it("holds headings as typed under an all-capitals text case", () => {
      expect(
        buildTextCaseCss({
          textCase: "uppercase",
          textCaseScope: "all",
          headingCase: "none",
        }),
      ).toBe(
        `body { text-transform: uppercase; }\n${CONTROLS}\n${HEADINGS} { text-transform: none; }`,
      );
    });

    it("leaves headings to inherit when never set", () => {
      expect(buildTextCaseCss({ textCaseScope: "all" })).not.toContain("h1");
    });
  });
});
