"use client";

import { usePathname } from "next/navigation";

export function LanguageSwitcher({ label, lang }: { label: string; lang: string }) {
  // The pathname may or may not carry the internal /he prefix, so strip either.
  const bare = usePathname().replace(/^\/(he|en)(?=\/|$)/, "") || "/";
  const href = lang === "he" ? bare : bare === "/" ? "/en" : `/en${bare}`;

  // A plain link: the document's lang and dir change, so load the page fresh.
  return (
    <a
      href={href}
      // Keep filters and the search query when switching language.
      onClick={(e) => { e.currentTarget.href = href + window.location.search; }}
      lang={lang} hrefLang={lang} className="rounded py-2 font-bold hover:underline">
      {label}
    </a>
  );
}
