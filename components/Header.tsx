import Link from "next/link";
import { localePath } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { socialItems } from "@/lib/media";
import { supportMenu } from "@/lib/support";
import type { Lang } from "@/lib/types";
import { getNavGroups } from "@/lib/view";
import { CartButton } from "./CartButton";
import { DesktopNav } from "./DesktopNav";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { SocialLinks } from "./SocialLinks";

const icons = {
  search: "M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z",
};

function Icon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d={path} />
    </svg>
  );
}

export async function Header({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const groups = await getNavGroups(lang);
  const social = socialItems();
  const support = supportMenu(lang);

  return (
    <>
      <p className="label-caps flex min-h-9 items-center justify-center bg-ink px-4 py-2 text-center">{t.announcement}</p>
      {/* Left to right in both languages, so nothing in this bar changes sides. */}
      <div dir="ltr" className="hidden bg-panel md:block">
        <div className="wrap">
          <div className="flex h-10 items-center justify-between border-b border-line text-muted [--track:0.2em]">
            <Link href={localePath(lang, "/contact")} lang={lang} className="label-caps text-xs lg:text-[0.6875rem] hover:text-paper">{t.footer.contact}</Link>
            <div className="flex items-center gap-4">
              {/* Only real links up here, as in the footer; the menu also shows what is still missing. */}
              <SocialLinks items={social.filter((item) => item.href)} labels={t.media} className="flex-nowrap [&_li>*]:size-8" />
              <LanguageSwitcher current={lang} label={t.languageMenu} />
            </div>
          </div>
        </div>
      </div>
      <header className="site-header sticky top-0 z-30 h-(--header-h) border-b border-line bg-ink">
        <div className="wrap flex h-full items-center gap-1 xl:gap-6">
          <Logo lang={lang} name={t.brand} />
          <DesktopNav
            groups={groups}
            labels={t.nav}
            promo={{ title: t.custom.title, text: t.custom.text, cta: t.custom.cta, href: localePath(lang, "/custom-design") }}
            support={support}
          />
          <div className="ms-auto flex items-center">
            <Link href={localePath(lang, "/search")} aria-label={t.nav.search} className="p-2">
              <Icon path={icons.search} />
            </Link>
            <MobileMenu support={support} social={social} socialLabels={t.media} groups={groups} labels={t.nav} />
            <CartButton lang={lang} labels={{ ...t.cart, onRequest: t.kit.onRequest }} name={t.nav.cart} closeLabel={t.nav.close} />
          </div>
          {/* On phones it stays at the right edge in both directions. */}
          <div className="md:hidden rtl:order-first">
            <LanguageSwitcher current={lang} label={t.languageMenu} short />
          </div>
        </div>
      </header>
    </>
  );
}
