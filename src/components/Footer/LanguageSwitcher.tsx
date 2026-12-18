"use client";

import { useLocale, useTranslations } from "next-intl";

import { Link, type Locale, usePathname } from "@/lib/i18n";

/** A language's name in that language, e.g. "Slovenčina" for `sk`. */
const nativeName = (locale: string) => {
  const name = new Intl.DisplayNames([locale], { type: "language" }).of(locale);
  return name
    ? name.charAt(0).toLocaleUpperCase(locale) + name.slice(1)
    : locale;
};

/**
 * Links to the page being read in each of the site's languages, for the
 * footer. Each is labelled by its code and named in its own language, so a
 * reader who can't read the current one can still find theirs.
 */
export const LanguageSwitcher = ({ locales }: { locales: Locale[] }) => {
  const current = useLocale();
  const pathname = usePathname();
  const t = useTranslations("menu");

  return (
    <nav aria-label={t("language")}>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 uppercase tracking-wide">
        {locales.map((locale) => {
          // The language being read is marked, not linked: a link to the page
          // already open goes nowhere, and shares its address with others
          // (the logo, on the homepage) under a different name.
          if (locale === current) {
            return (
              <li key={locale}>
                <span
                  lang={locale}
                  title={nativeName(locale)}
                  aria-current="true"
                  // Marked by an underline, not by dimming the others: the
                  // footer text is only just above contrast on some themes
                  // (5.6:1 on Metropol's blue), with no room to fade it.
                  className="underline underline-offset-4"
                >
                  {locale}
                </span>
              </li>
            );
          }

          return (
            <li key={locale}>
              <Link
                href={pathname}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                title={nativeName(locale)}
                className="hover:underline hover:underline-offset-4"
              >
                {locale}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
