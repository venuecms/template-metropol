import { SearchIcon, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef } from "react";

import { cn } from "@/lib/utils";

import { Input } from "../ui/Input";
import { useSearchQuery } from "./provider";

export const SearchInput = ({ className }: { className?: string }) => {
  const t = useTranslations("menu");
  const { query, setQuery, reset, isActive, setActive } = useSearchQuery();

  // Generated, not fixed: the nav renders in both the desktop and the mobile
  // header (CSS shows one), so a fixed id would be on the page twice.
  const inputId = useId();
  const fieldId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isActive) {
      inputRef.current?.focus();
    } else if (fieldRef.current?.contains(document.activeElement)) {
      // Closed from inside the field (its close button, Escape): hand focus
      // back to the button that opened it rather than dropping it on <body>.
      openButtonRef.current?.focus();
    }
  }, [isActive]);

  return (
    <div
      className={cn(
        // Sized in em off text-sm, so the icons and field grow with the fluid
        // type scale; Lucide strokes scale with the icon, so weight follows.
        "flex h-[1.5em] justify-end text-sm",
        className,
        isActive && "absolute left-0 w-full gap-4",
      )}
    >
      <button
        ref={openButtonRef}
        type="button"
        onClick={() => setActive(true)}
        aria-label={t("search")}
        aria-expanded={isActive}
        aria-controls={fieldId}
        className="flex shrink-0 items-center"
      >
        <SearchIcon className="size-[1.5em]" aria-hidden />
      </button>
      <div
        ref={fieldRef}
        id={fieldId}
        // Collapsed to no width while closed; inert keeps its field and close
        // button out of the tab order and away from screen readers until then.
        inert={!isActive}
        className={cn(
          "grid grid-cols-[1fr,auto] items-center gap-4 overflow-hidden transition-[width] duration-300 ease-in-out",
          isActive ? "w-full" : "w-0",
        )}
      >
        <label className="sr-only" htmlFor={inputId}>
          {t("search")}
        </label>
        <Input
          id={inputId}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              reset();
            }
          }}
          ref={inputRef}
          // pb nudges the text up: Metropol's custom font carries extra space
          // above its capitals, which sits them low in a centered line. In em
          // so the nudge scales with the fluid type size.
          className="h-[1.5em] border-primary bg-primary px-2 pb-[0.15em] pt-0 leading-none text-background"
        />
        <button
          type="button"
          onClick={reset}
          aria-label={t("close_search")}
          className="flex items-center"
        >
          <X className="size-[1.5em]" aria-hidden />
        </button>
      </div>
    </div>
  );
};
