"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import type { Lang } from "@/lib/types";

const names: Record<Lang, { full: string; short: string }> = {
  he: { full: "עברית", short: "עב" },
  en: { full: "English", short: "EN" },
};

type Props = { current: Lang; label: string; short?: boolean };

/** Same physical layout in both languages: always left to right, fixed width. */
export function LanguageSwitcher({ current, label, short = false }: Props) {
  // The pathname may or may not carry the internal /he prefix, so strip either.
  const bare = usePathname().replace(/^\/(he|en)(?=\/|$)/, "") || "/";
  const [open, setOpen] = useState(false);
  // Filters, page and search text live in the query; read it when the menu opens.
  const [query, setQuery] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const form = short ? "short" : "full";
  const hrefs: Record<Lang, string> = { he: bare, en: bare === "/" ? "/en" : `/en${bare}` };

  return (
    <div
      dir="ltr"
      className="relative [--track:0.12em]"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={`language-${form}`}
        aria-label={`${label}: ${names[current].full}`}
        className={`flex h-10 items-center gap-1.5 text-xs lg:text-[0.6875rem] font-normal tracking-(--track) normal-case ${short ? "w-[4.25rem] justify-center" : "justify-end"}`}
        onClick={(e) => {
          // Safari does not focus clicked buttons, and blur is what closes the menu.
          e.currentTarget.focus();
          setQuery(window.location.search);
          setOpen(!open);
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
        </svg>
        <span lang={current} className={`text-start whitespace-nowrap ${short ? "w-5" : "w-11"}`}>{names[current][form]}</span>
        <span aria-hidden="true" className="size-1.5 shrink-0 -translate-y-0.5 rotate-45 border-r border-b border-current" />
      </button>
      <ul id={`language-${form}`} hidden={!open} className="light absolute top-full right-0 z-40 min-w-32 border border-line py-1 shadow-xl">
        {(["he", "en"] as const).map((lang) => (
          <li key={lang}>
            {/* A plain link: the document's lang and dir change, so load the page fresh. */}
            <a
              href={hrefs[lang] + query}
              hrefLang={lang}
              lang={lang}
              aria-current={lang === current ? "true" : undefined}
              className="flex min-h-10 items-center justify-between gap-4 px-4 text-xs lg:text-[0.6875rem] tracking-(--track) normal-case hover:bg-panel focus-visible:-outline-offset-3 aria-[current]:font-bold"
            >
              {names[lang].full}
              {lang === current && <span aria-hidden="true">✓</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
