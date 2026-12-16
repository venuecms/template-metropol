/**
 * The look shared by every signup form on the site — Venue's own list and
 * SmartEmailing's — so a reader sees one form whichever list it files to.
 */

/**
 * The form's colors for each scheme. Inverted is for a surface filled with the
 * page's text color — the footer — where the usual primary border and button
 * would vanish into the fill: there the page's background takes their place.
 */
export const tones = {
  default: {
    text: "text-primary",
    field:
      "border-primary text-primary placeholder:text-primary focus-visible:outline-primary",
    button:
      "border-primary bg-primary text-background focus-visible:outline-primary",
    error: "text-error",
  },
  inverted: {
    text: "text-background",
    field:
      "border-background text-background placeholder:text-background focus-visible:outline-background",
    button:
      "border-background bg-background text-primary focus-visible:outline-background",
    // The themes define no error color against their text color, so a message
    // keeps to the surface's own text, where it is sure to be legible.
    error: "text-background",
  },
};

// Set in text-xs with its spacing in em, so padding and gaps keep their
// proportion to the type as the fluid scale grows.
export const formClass = "flex max-w-[72ch] flex-col gap-[0.5em] text-xs";

/** The field and button, stacked on narrow screens and side by side above. */
export const rowClass = "flex flex-col gap-[1em] sm:flex-row sm:gap-[2em]";

const focusClass =
  "focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

export const fieldClass = `min-w-0 flex-1 border-2 bg-transparent px-[1em] py-[0.75em] leading-none ${focusClass}`;

export const buttonClass = `border-2 px-[2em] py-[0.75em] leading-none hover:opacity-80 disabled:opacity-50 ${focusClass}`;
