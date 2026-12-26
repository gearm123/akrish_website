import { loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartPage } from "@/components/CartPage";
import { fill, isLang } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/cart">): Promise<Metadata> {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  return buildMetadata({ lang, path: "/cart", title: fill(t.listing.metaTitle, { name: t.cart.title }), description: t.cart.description, noindex: true });
}

export default async function Page({ params }: PageProps<"/[lang]/cart">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <div className="light">
      <div className="wrap py-10 md:py-14">
        <div className="max-w-2xl">
          <h1 className="mb-4 text-3xl md:text-5xl">{t.cart.title}</h1>
          <CartPage lang={lang} labels={{ ...t.cart, onRequest: t.kit.onRequest }} />
        </div>
      </div>
    </div>
  );
}
