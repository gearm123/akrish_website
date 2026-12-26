import { loadContent } from "@/lib/content/store";
import Link from "next/link";
import { lang as rootLang } from "next/root-params";
import { fill, isLang, localePath } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";

export default async function NotFound() {
  await loadContent();
  const value = await rootLang();
  const lang = value && isLang(value) ? value : "he";
  const t = getDictionary(lang);

  return (
    <div className="wrap py-24 text-center md:py-32">
      <title>{fill(t.listing.metaTitle, { name: t.notFound.title })}</title>
      <p aria-hidden="true" className="font-heading text-7xl font-black text-accent md:text-9xl">404</p>
      <h1 className="mt-4 text-3xl md:text-5xl">{t.notFound.title}</h1>
      <p className="mt-3 text-muted">{t.notFound.text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={localePath(lang, "/")} className="btn">{t.notFound.back}</Link>
        <Link href={localePath(lang, "/search")} className="btn">{t.notFound.search}</Link>
      </div>
    </div>
  );
}
