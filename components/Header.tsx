import Link from "next/link";
import { getDictionary, localePath } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { getNavTree } from "@/lib/view";
import { DesktopNav } from "./DesktopNav";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";

const icons = {
  search: "M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z",
  cart: "M5 8h14v13H5zM9 8V6a3 3 0 0 1 6 0v2",
};

function IconButton({ label, path }: { label: string; path: string }) {
  // Visual only for now.
  return (
    <button type="button" aria-label={label} aria-disabled="true" className="p-2">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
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
      <p className="label-caps flex min-h-9 items-center justify-center bg-ink px-4 py-2 text-center">{t.announcement}</p>
      <div className="hidden bg-panel md:block">
        <div className="wrap">
          <div className="label-caps flex h-10 items-center justify-between border-b border-line text-[0.6875rem] text-muted">
            <a href="#contact" className="hover:text-paper">{t.footer.contact}</a>
            <LanguageSwitcher {...t.language} />
          </div>
        </div>
      </div>
      <header className="site-header sticky top-0 z-30 h-(--header-h) border-b border-line bg-ink">
        <div className="wrap flex h-full items-center gap-1 xl:gap-6">
          <Link href={localePath(lang, "/")} dir="ltr" className="font-heading text-2xl font-black italic tracking-wider">
            {t.brand}
          </Link>
          <DesktopNav
            tree={tree}
            labels={t.nav}
            promo={{ title: t.custom.title, text: t.custom.text, cta: t.custom.cta, href: `${localePath(lang, "/")}#contact` }}
          />
          <div className="ms-auto flex items-center">
            <IconButton label={t.nav.search} path={icons.search} />
            <MobileMenu tree={tree} labels={t.nav} language={t.language} />
            <IconButton label={t.nav.cart} path={icons.cart} />
          </div>
        </div>
      </header>
    </>
  );
}
