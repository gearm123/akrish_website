import Link from "next/link";
import { getCategories } from "@/lib/catalog";
import { fill, getDictionary, localePath, tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export async function Footer({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const f = t.footer;
  const categories = await getCategories();

  return (
    <footer id="contact" className="border-t border-line bg-panel">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <h2 className="text-lg">{f.contact}</h2>
          <dl className="mt-3 space-y-2 text-muted">
            <div className="flex gap-2">
              <dt>{f.phoneLabel}:</dt>
              <dd dir="ltr">{f.phone}</dd>
            </div>
            <div className="flex gap-2">
              <dt>{f.emailLabel}:</dt>
              <dd dir="ltr">{f.email}</dd>
            </div>
          </dl>
        </div>
        <nav aria-labelledby="footer-links">
          <h2 id="footer-links" className="text-lg">{f.links}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={localePath(lang, `/${c.slug}`)} className="text-muted hover:text-paper hover:underline">
                  {tr(c.name, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-lg">{f.newsletter}</h2>
          <p className="mt-3 text-muted">{f.newsletterText}</p>
          {/* Visual only: not a form, so nothing is submitted. */}
          <div className="mt-3 flex gap-2">
            <input
              type="email"
              aria-label={f.newsletterPlaceholder}
              placeholder={f.newsletterPlaceholder}
              className="min-w-0 flex-1 rounded border border-field bg-ink px-3 py-2"
            />
            <button type="button" aria-disabled="true" className="rounded bg-accent px-4 py-2 font-bold text-white">
              {f.subscribe}
            </button>
          </div>
        </div>
      </div>
      <p className="border-t border-line px-4 py-4 text-center text-sm text-muted">
        {fill(f.rights, { year: String(new Date().getFullYear()) })}
      </p>
    </footer>
  );
}
