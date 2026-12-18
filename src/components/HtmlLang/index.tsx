"use client";

import { useEffect } from "react";

/**
 * Sets the page language on <html>. The root layout can't put `lang` there
 * itself: reading the locale from params outside a Suspense boundary blocks
 * the prerendered shell, and the production build refuses it. So the
 * attribute is set once the page hydrates, and again on a language switch.
 */
export const HtmlLang = ({ locale }: { locale: string }) => {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return null;
};
