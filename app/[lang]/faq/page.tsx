import { loadContent } from "@/lib/content/store";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SupportPage, supportMetadata } from "@/components/SupportPage";
import { faqFor } from "@/lib/faq";
import { isLang, localePath } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { keep } from "@/lib/keep";
import { RichText } from "@/components/Rich";

export function generateMetadata({ params }: PageProps<"/[lang]/faq">) {
  return supportMetadata(params, "/faq", "faq");
}

export default async function FaqPage({ params }: PageProps<"/[lang]/faq">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <SupportPage lang={lang} path="/faq" title={t.support.faq.title}>
      <div className="max-w-3xl">
        {faqFor(lang).map((group) => (
          <section key={group.id} aria-labelledby={group.id} className="mb-10">
            <h2 id={group.id} className="border-b border-paper pb-3 text-2xl">{t.support.faq.groups[group.id]}</h2>
            {group.items.map(([question, answer]) => (
              <div key={question} className="border-b border-line py-4">
                <h3 className="text-lg normal-case!">{keep(question)}</h3>
                {/* The same answers as on the category pages. */}
                <div data-shared className="mt-2 text-muted">
                  <RichText text={answer} />
                </div>
              </div>
            ))}
          </section>
        ))}
        <Link href={localePath(lang, "/terms")} className="btn">{t.support.faq.terms}</Link>
      </div>
    </SupportPage>
  );
}
