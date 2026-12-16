"use client";

import { useTranslations } from "next-intl";
import { useActionState, useId, useMemo } from "react";

import { cn } from "@/lib/utils";
import { useSiteKey } from "@/lib/utils/VenueProvider";

import { type SignupState, subscribeToMailingList } from "./actions";
import { buttonClass, fieldClass, formClass, rowClass, tones } from "./styles";

const initialState: SignupState = { status: "idle" };

export const EmailSignupForm = ({
  tags = [],
  inverted = false,
  className,
}: {
  /** Ids of the tags a signup is filed under, from the content node. */
  tags?: string[];
  /** For a surface filled with the page's text color, like the footer. */
  inverted?: boolean;
  className?: string;
}) => {
  const tone = tones[inverted ? "inverted" : "default"];
  const t = useTranslations("signup");
  const inputId = useId();
  const messageId = useId();
  const siteKey = useSiteKey();

  // Bound rather than wrapped in a closure, so the form posts to the server
  // action directly and still submits before hydration.
  const action = useMemo(
    () => subscribeToMailingList.bind(null, siteKey ?? "", tags),
    [siteKey, tags],
  );
  const [state, formAction, pending] = useActionState(action, initialState);

  // Outside a VenueProvider there is no site to sign anyone up to.
  if (!siteKey) {
    return null;
  }

  if (state.status === "success") {
    return (
      <p role="status" className={cn("text-xs", tone.text, className)}>
        {t("success")}
      </p>
    );
  }

  const isError = state.status !== "idle";
  const message =
    state.status === "rate_limited"
      ? state.retryAfter
        ? t("rate_limited_seconds", { seconds: Math.ceil(state.retryAfter) })
        : t("rate_limited")
      : isError
        ? t(state.status)
        : null;

  return (
    <form action={formAction} className={cn(formClass, className)}>
      {/* Kept for screen readers; the placeholder carries it on screen. */}
      <label htmlFor={inputId} className="sr-only">
        {t("label")}
      </label>
      <div className={rowClass}>
        <input
          id={inputId}
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          placeholder={t("placeholder")}
          aria-invalid={state.status === "invalid" || undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(fieldClass, tone.field)}
        />
        <button
          type="submit"
          disabled={pending}
          className={cn(buttonClass, tone.button)}
        >
          {pending ? t("submitting") : t("submit")}
        </button>
      </div>
      <p
        id={messageId}
        role="alert"
        className={cn(tone.error, !message && "sr-only")}
      >
        {message}
      </p>
    </form>
  );
};
