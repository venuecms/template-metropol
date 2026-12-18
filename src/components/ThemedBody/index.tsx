import { getSite } from "@venuecms/sdk-next";
import {
  Atkinson_Hyperlegible_Next,
  Cardo,
  EB_Garamond,
  Hanken_Grotesk,
  Host_Grotesk,
  IBM_Plex_Mono,
  Inter,
  Jost,
  Open_Sans,
  Questrial,
  Schibsted_Grotesk,
} from "next/font/google";
import { ReactNode } from "react";

import { templateConfigOf } from "@/lib/utils/templateConfig";

import {
  FILTERABLE_IMAGE_CLASS,
  HELD_FILTER_CLASS,
  IMAGE_FALLBACK_CLASS,
} from "@/components/VenueImage";

import { ThemeProvider } from "./ThemeProvider";
import { buildThemeColorOverrideCss } from "./colors";
import { customFontUrl } from "./customFont";
import { buildImageFallbackCss } from "./imageFallback";
import { buildLogoScaleCss } from "./logoScale";
import { buildTextCaseCss } from "./textCase";
import { themeIdOf } from "./theme";
import { buildTypeScaleCss } from "./typeScale";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["500", "800"],
  display: "swap",
});

const SchibstedGrotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const HankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["600", "900"],
  display: "swap",
});

const HostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["500", "800"],
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  display: "swap",
});

const IBMPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "500"],
  display: "swap",
});

const OpenSans = Open_Sans({
  subsets: ["latin"],
  weight: ["300", "500"],
  display: "swap",
});

// Next's font metrics table has no entry for this family yet, so it can't
// build a size-matched fallback and warns at build time; skip that step.
const AtkinsonHyperlegibleNext = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["500", "800"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["system-ui", "Arial", "sans-serif"],
});

// Questrial comes in a single weight, so bold text is synthesized by the browser.
const questrial = Questrial({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const cardo = Cardo({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const ThemeFonts = {
  Inter: inter.style,
  EB_Garamond: ebGaramond.style,
  Schibsted_Grotesk: SchibstedGrotesk.style,
  Hanken_Grotesk: HankenGrotesk.style,
  Host_Grotesk: HostGrotesk.style,
  jost: jost.style,
  IBM_Plex_Mono: IBMPlexMono.style,
  Open_Sans: OpenSans.style,
  Cardo: cardo.style,
  Atkinson_Hyperlegible_Next: AtkinsonHyperlegibleNext.style,
  Questrial: questrial.style,
  default: SchibstedGrotesk.style,
  custom: { fontFamily: "custom" },
};

/**
 * The duotone image filter. Each image goes grayscale, then a layer of the
 * tint color (`--tint`) is screened over it: black takes the tint, white
 * stays white, and the grays between run from one to the other. Being CSS, it
 * follows the theme and any color override with no image processing.
 *
 * It reaches only images that opt in through VenueImage's `filter`, in two
 * independent sets:
 *
 * - Listing images, unless a site sets `imageDuotone: false` (Duotone
 *   Listing Images), in the site-wide Duotone Tint Color. Hovering one fades
 *   it back to full color — only where a pointer can hover, so a tap on a
 *   touch screen doesn't leave it stuck in color.
 * - Images marked with VenueImage's `holdFilter`: homepage featured events,
 *   with text set over them. Tinted unless their section's Duotone Image is
 *   off, in its Overlay Color, and held on hover; the listing setting never
 *   reaches them.
 *
 * Fades are skipped for readers who ask for reduced motion. Screen lightens
 * towards white, so the effect suits light themes; on a dark one the
 * highlights still come out white rather than the theme's background.
 */
const duotoneCss = (selector: string, fadeOnHover: boolean) => {
  // A site's stand-in for a missing image takes the filter like the image.
  const pictures = `${selector} :is(img, .${IMAGE_FALLBACK_CLASS})`;

  return `
  ${pictures} { filter: grayscale(1) contrast(1.1); }
  ${selector}::after {
    content: "";
    position: absolute;
    inset: 0;
    background: hsla(var(--tint));
    mix-blend-mode: screen;
    pointer-events: none;
  }${
    fadeOnHover
      ? `
  @media (hover: hover) {
    ${selector}:hover :is(img, .${IMAGE_FALLBACK_CLASS}) { filter: none; }
    ${selector}:hover::after { opacity: 0; }
  }
  @media (prefers-reduced-motion: no-preference) {
    ${pictures} { transition: filter 400ms ease; }
    ${selector}::after { transition: opacity 400ms ease; }
  }`
      : ""
  }
`;
};

/** Listing images: every filtered image that doesn't hold its filter. */
const imageDuotoneCss = duotoneCss(
  `.${FILTERABLE_IMAGE_CLASS}:not(.${HELD_FILTER_CLASS})`,
  true,
);

/** Featured event images, whatever the listing setting. */
const featuredTintCss = duotoneCss(
  `.${FILTERABLE_IMAGE_CLASS}.${HELD_FILTER_CLASS}`,
  false,
);
export const ThemedBody = async ({
  children,
  siteKey,
}: {
  children: ReactNode;
  /** The site being rendered, from the route; picks its image fallback. */
  siteKey?: string;
}) => {
  const { data: site } = await getSite();

  const templateConfig = templateConfigOf(site);

  const themeId = themeIdOf(templateConfig);
  const fontName =
    typeof templateConfig.fontName === "string"
      ? templateConfig.fontName
      : "Questrial";
  const colorOverrideCss = buildThemeColorOverrideCss(templateConfig, themeId);
  // On unless a site switches it off: a site that never saved the setting has
  // no value for it, and the schema's default only reaches the settings form.
  const imageDuotone = templateConfig.imageDuotone !== false;
  const textCaseCss = buildTextCaseCss(templateConfig);
  const typeScaleCss = buildTypeScaleCss(templateConfig);
  const logoScaleCss = buildLogoScaleCss(templateConfig);
  const imageFallbackCss = buildImageFallbackCss(siteKey);
  // Unset or unknown takes Questrial, the schema default. The "default"
  // option is a saved choice of its own: Schibsted Grotesk.
  const fontStyle =
    ThemeFonts[fontName as keyof typeof ThemeFonts] ?? ThemeFonts.Questrial;
  const customFontSrc =
    fontName === "custom" && site ? await customFontUrl(site.id) : null;

  return (
    <ThemeProvider attribute="class" forcedTheme={themeId}>
      {/* Hoisted into <head> by React so the site's colors land with the rest
          of the stylesheets rather than flashing in mid-body. */}
      {colorOverrideCss && (
        <style href="venue-theme-colors" precedence="high">
          {colorOverrideCss}
        </style>
      )}
      {/* Applied to <body> rather than only the wrapper div so content that
          portals to document.body (e.g. the mobile nav dialog) inherits it. */}
      <style href="venue-theme-font" precedence="high">
        {`body { font-family: ${fontStyle.fontFamily}; }`}
      </style>
      {textCaseCss && (
        <style href="venue-text-case" precedence="high">
          {textCaseCss}
        </style>
      )}
      {typeScaleCss && (
        <style href="venue-type-scale" precedence="high">
          {typeScaleCss}
        </style>
      )}
      {logoScaleCss && (
        <style href="venue-logo-scale" precedence="high">
          {logoScaleCss}
        </style>
      )}
      {imageDuotone && (
        <style href="venue-image-duotone" precedence="high">
          {imageDuotoneCss}
        </style>
      )}
      {imageFallbackCss && (
        <style href="venue-image-fallback" precedence="high">
          {imageFallbackCss}
        </style>
      )}
      <style href="venue-featured-tint" precedence="high">
        {featuredTintCss}
      </style>
      <div className="flex min-h-screen flex-col" style={fontStyle}>
        {customFontSrc && (
          <style>
            {`
              @font-face {
                font-family: 'custom';
                src: url('${customFontSrc}') format('woff2');
                font-weight: normal;
                font-style: normal;
                font-display: swap;
              }
            `}
          </style>
        )}
        {children}
      </div>
    </ThemeProvider>
  );
};
