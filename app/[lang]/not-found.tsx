import Link from "next/link";
import { lang as rootLang } from "next/root-params";
import { getDictionary, isLang, localePath } from "@/lib/i18n";

export default async function NotFound() {
  const value = await rootLang();
  const lang = value && isLang(value) ? value : "he";
  const t = getDictionary(lang);

  return (
    <div className="mx-auto max-w-7xl px-4 py-24 text-center">
      <h1 className="text-4xl">{t.notFound.title}</h1>
      <p className="mt-3 text-muted">{t.notFound.text}</p>
      <Link href={localePath(lang, "/")} className="mt-6 inline-block rounded bg-accent px-6 py-3 font-bold text-white">
        {t.notFound.back}
      </Link>
    </div>
  );
}
