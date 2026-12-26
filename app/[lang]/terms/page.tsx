import { content, loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fill, isLang } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { buildMetadata } from "@/lib/seo";
import { termsVersion } from "@/lib/terms";
import { keep } from "@/lib/keep";
import { RichText } from "@/components/Rich";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  // Noindex until the site is live, like every page built this way.
  return buildMetadata({ lang, path: "/terms", title: fill(t.listing.metaTitle, { name: t.terms.title }), description: t.terms.description });
}

export default async function TermsPage({ params }: PageProps<"/[lang]/terms">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <div className="light">
      <div className="wrap py-10 md:py-14">
        <div className="max-w-2xl">
          <p className="mb-5 border-4 border-[#b3261e] p-4 text-lg font-bold">{t.terms.draft}</p>
          <h1 className="text-3xl md:text-5xl">{t.terms.title}</h1>
          {lang === "en" && <p className="mt-4 font-bold">{t.terms.translation}</p>}
          {content().terms[lang].map((section) => (
            <section key={section.title} className="mt-8">
              <h2 className="text-xl">{keep(section.title)}</h2>
              <div className="mt-3">
                <RichText text={section.paragraphs} />
              </div>
            </section>
          ))}
          <p className="mt-10 text-sm text-muted">
            {t.terms.version}: <bdi>{termsVersion()}</bdi>
          </p>
        </div>
      </div>
    </div>
  );
}
