/**
 * Recognises a SmartEmailing web form by its hosted "display form" URL.
 *
 * The CMS editor has no block for third-party form HTML: pasted HTML lands as
 * text, and an iframe with only `srcdoc` crashes the SDK's iframe renderer,
 * which reads `src` unguarded. A pasted URL is the one thing an author can
 * place, and it arrives as a `linkCard` node. That same URL is the form's POST
 * target, so the template can draw the form natively from it.
 */

const HOST = "app.smartemailing.cz";

/** `/public/web-forms-v2/display-form/<account id>-<form guid>` */
const FORM_PATH = /^\/public\/web-forms-v2\/display-form\/\d+-[a-z0-9]+\/?$/i;

/** The URL a form posts to, or null when `href` is not a SmartEmailing form. */
export const smartEmailingFormAction = (href: unknown): string | null => {
  if (typeof href !== "string") {
    return null;
  }

  let url: URL;
  try {
    url = new URL(href.trim());
  } catch {
    return null;
  }

  if (
    url.protocol !== "https:" ||
    url.hostname !== HOST ||
    !FORM_PATH.test(url.pathname)
  ) {
    return null;
  }

  // Tracking parameters an author copied along are not part of the form.
  return `${url.origin}${url.pathname}`;
};
