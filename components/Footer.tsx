import Link from "next/link";
import { businessInfo } from "@/lib/business";
import { content } from "@/lib/content/store";
import { getCategories } from "@/lib/catalog";
import { fill, localePath, tr } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { writesClosed } from "@/lib/crm";
import { socialItems } from "@/lib/media";
import { supportMenu } from "@/lib/support";
import type { Lang } from "@/lib/types";
import { FooterCategories } from "./FooterCategories";
import { Logo } from "./Logo";
import { NewsletterForm } from "./NewsletterForm";
import { SocialLinks } from "./SocialLinks";

const title = "label-caps font-sans text-[0.8125rem]";

export async function Footer({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const f = t.footer;
  const support = supportMenu(lang);
  const categories = await getCategories();
  const { addressLine, mapsUrl, phone, phoneHref } = businessInfo();
  const link = (id: string) => {
    const category = categories.find((c) => c.id === id)!;
    return { name: tr(category.name, lang), href: localePath(lang, `/${category.slug}`) };
  };
  const groups = [...content().navGroups].sort((a, b) => a.footerOrder - b.footerOrder).map((group) => ({
    id: group.id,
    name: tr(group.name, lang),
    href: link(group.categoryIds[0]).href,
    // A group of one category has nothing more to list.
    links: group.categoryIds.length > 1 ? group.categoryIds.map(link) : [],
  }));

  return (
    <footer id="contact" className="dark-texture border-t-2 border-accent bg-ink">
      <div className="wrap grid gap-8 py-10 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1.3fr_1.6fr]">
        <div>
          <p dir="ltr" className="flex rtl:justify-end">
            <Logo lang={lang} name={t.brand} />
          </p>
          <SocialLinks items={socialItems().filter((item) => item.href)} labels={t.media} className="mt-4" />
        </div>
        <div>
          <h2 className={title}>{f.contact}</h2>
          <dl className="mt-4 text-sm text-muted lg:space-y-2">
            <div className="flex gap-2 max-lg:min-h-10 max-lg:items-center">
              <dt>{f.phoneLabel}:</dt>
              <dd dir="ltr">
                <a href={phoneHref} className="tap hover:underline">{phone}</a>
              </dd>
            </div>
            <div className="flex gap-2 max-lg:min-h-10 max-lg:items-center">
              <dt>{f.addressLabel}:</dt>
              <dd>
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="tap-text underline">
                  {tr(addressLine, lang)}
                  <span className="sr-only"> ({t.media.newTab})</span>
                </a>
              </dd>
            </div>
          </dl>
          <nav aria-labelledby="footer-support" className="mt-6">
            <h2 id="footer-support" className={title}>{support.name}</h2>
            <ul className="mt-3 text-sm text-muted">
              {support.links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-block py-1 max-lg:py-2.5 hover:underline">{item.name}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <nav aria-labelledby="footer-links">
          <h2 id="footer-links" className={title}>{f.links}</h2>
          <FooterCategories groups={groups} labels={f} />
        </nav>
        <div>
          <h2 className={title}>{f.newsletter}</h2>
          <p className="mt-4 text-sm text-muted">{f.newsletterText}</p>
          {!writesClosed() ? (
            <NewsletterForm lang={lang} labels={f} />
          ) : (
          /* Visual only: not a form, so nothing is submitted. */
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="email"
              dir="ltr"
              aria-label={f.newsletterPlaceholder}
              placeholder={f.newsletterPlaceholder}
              className="min-w-0 flex-[999_1_15rem] rounded-[3px] border border-field bg-black px-3 py-2 text-sm"
            />
            <button type="button" aria-disabled="true" className="label-caps grow rounded-[3px] bg-white px-4 py-3 text-black">
              {f.subscribe}
            </button>
          </div>
          )}
        </div>
      </div>
      <p className="label-caps border-t border-line px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] text-center text-xs lg:text-[0.6875rem] text-muted">
        {fill(f.rights, { year: String(new Date().getFullYear()) })}
        {" · "}
        <Link href={localePath(lang, "/terms")} className="tap-text underline">{t.terms.title}</Link>
        {" · "}
        <Link href={localePath(lang, "/photo-credits")} className="tap-text underline">{t.photoCredits.title}</Link>
      </p>
    </footer>
  );
}
