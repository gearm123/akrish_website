import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckoutSummary } from "@/components/CheckoutSummary";
import { whatsappNumber } from "@/data/site-media";
import { fill, getDictionary, isLang } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({ lang, path: "/checkout", title: fill(t.listing.metaTitle, { name: t.cart.summary }), description: t.cart.description, noindex: true });
}

export default async function Page({ params }: PageProps<"/[lang]/checkout">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <div className="light">
      <div className="wrap py-10 md:py-14">
        <div className="max-w-2xl">
          <h1 className="mb-4 text-3xl md:text-5xl">{t.cart.summary}</h1>
          <CheckoutSummary lang={lang} labels={{ ...t.cart, onRequest: t.kit.onRequest }} whatsapp={whatsappNumber} newTab={t.media.newTab} />
        </div>
      </div>
    </div>
  );
}
