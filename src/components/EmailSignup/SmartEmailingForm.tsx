"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useId } from "react";

import { cn } from "@/lib/utils";

import { buttonClass, fieldClass, formClass, rowClass, tones } from "./styles";

/**
 * A SmartEmailing web form, drawn in the site's own signup style.
 *
 * It posts the fields SmartEmailing's embed code posts, straight to the form's
 * URL, so the subscriber lands on SmartEmailing's list and the reader is taken
 * to the confirmation page set up for the form there. The embed's scripts —
 * client validation, email-typo suggestions, popup behaviour — are left out:
 * the browser checks the address, and SmartEmailing checks it again.
 */
export const SmartEmailingForm = ({
  action,
  inverted = false,
  className,
}: {
  /** The form's display-form URL; see `smartEmailingFormAction`. */
  action: string;
  /** For a surface filled with the page's text color, like the footer. */
  inverted?: boolean;
  className?: string;
}) => {
  const tone = tones[inverted ? "inverted" : "default"];
  const t = useTranslations("signup");
  const inputId = useId();

  // SmartEmailing records which page a signup came from. Read at submit, so a
  // reader who navigated client-side reports the page they were on.
  const setReferrer = (event: FormEvent<HTMLFormElement>) => {
    const field = event.currentTarget.elements.namedItem("referrer");
    if (field instanceof HTMLInputElement) {
      field.value = window.location.href;
    }
  };

  return (
    <form
      action={action}
      method="post"
      onSubmit={setReferrer}
      className={cn(formClass, className)}
    >
      {/* Kept for screen readers; the placeholder carries it on screen. */}
      <label htmlFor={inputId} className="sr-only">
        {t("label")}
      </label>
      <div className={rowClass}>
        <input
          id={inputId}
          name="fields[df_emailaddress]"
          type="email"
          autoComplete="email"
          required
          placeholder={t("placeholder")}
          className={cn(fieldClass, tone.field)}
        />
        <button
          type="submit"
          name="_submit"
          value={t("submit")}
          className={cn(buttonClass, tone.button)}
        >
          {t("submit")}
        </button>
      </div>
      <input type="hidden" name="referrer" defaultValue="" />
      <input type="hidden" name="sessionid" defaultValue="" />
      <input type="hidden" name="sessionUid" defaultValue="" />
      {/* The signal SmartEmailing's form framework (Nette) submits on. */}
      <input
        type="hidden"
        name="_do"
        value="webFormHtmlRenderer-webFormForm-submit"
      />
    </form>
  );
};
