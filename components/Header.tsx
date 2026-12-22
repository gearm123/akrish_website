import Link from "next/link";
import { getDictionary, localePath } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { getNavTree } from "@/lib/view";
import { DesktopNav } from "./DesktopNav";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";

const icons = {
  search: "M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z",
  cart: "M3 4h2l2.4 11h11l2-8H6.2M9 20h.01M17 20h.01",
};

function IconButton({ label, path }: { label: string; path: string }) {
  // Visual only for now.
  return (
    <button type="button" aria-label={label} aria-disabled="true" className="p-2">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d={path} />
      </svg>
    </button>
  );
}

export async function Header({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const tree = await getNavTree(lang);

  return (
    <>
      <p className="bg-accent px-4 py-2 text-center text-sm font-bold text-white">{t.announcement}</p>
      <header className="sticky top-0 z-20 border-b border-line bg-ink">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2">
          <MobileMenu tree={tree} labels={t.nav} language={t.language} />
          <Link href={localePath(lang, "/")} dir="ltr" className="text-2xl font-black italic tracking-wider">
            {t.brand}
          </Link>
          <div className="ms-auto flex items-center gap-1">
            <span className="hidden sm:inline">
              <LanguageSwitcher {...t.language} />
            </span>
            <IconButton label={t.nav.search} path={icons.search} />
            <IconButton label={t.nav.cart} path={icons.cart} />
          </div>
        </div>
        <DesktopNav tree={tree} labels={t.nav} />
      </header>
    </>
  );
}
