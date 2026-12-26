import { content, loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CheckoutSummary } from "@/components/CheckoutSummary";
import { businessInfo } from "@/lib/business";
import { writesClosed } from "@/lib/crm";
import { fill, isLang } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { buildMetadata } from "@/lib/seo";
import { termsVersion } from "@/lib/terms";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({ lang, path: "/checkout", title: fill(t.listing.metaTitle, { name: t.checkout.title }), description: t.checkout.description, noindex: true });
}

export default async function Page({ params }: PageProps<"/[lang]/checkout">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  // CRM_MODE is read when the page is asked for, not when it was built.
  await connection();

  return (
    <div className="light">
      <div className="wrap py-10 md:py-14">
        <div className="max-w-2xl lg:max-w-6xl">
          <h1 className="mb-4 text-3xl md:text-5xl">{t.checkout.title}</h1>
          <CheckoutSummary
            lang={lang}
            labels={t.checkout}
            cartLabels={{ ...t.cart, onRequest: t.kit.onRequest }}
            closed={writesClosed()}
            whatsapp={content().whatsappNumber}
            newTab={t.media.newTab}
            termsVersion={termsVersion()}
            addressLine={businessInfo().addressLine}
          />
        </div>
      </div>
    </div>
  );
}
