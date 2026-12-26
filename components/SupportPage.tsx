import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { fill, isLang } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { loadContent } from "@/lib/content/store";
import { breadcrumbList } from "@/lib/jsonld";
import { keep } from "@/lib/keep";
import { buildMetadata } from "@/lib/seo";
import type { Lang } from "@/lib/types";
import { Breadcrumbs } from "./Breadcrumbs";
import { JsonLd } from "./JsonLd";

export async function supportMetadata(params: Promise<{ lang: string }>, path: string, page: "contact" | "installation" | "faq" | "custom"): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  await loadContent();
  const t = getDictionary(lang);
  const { title, description } = t.support[page];
  return buildMetadata({ lang, path, title: fill(t.listing.metaTitle, { name: title }), description });
}

/** The head shared by the support pages: breadcrumbs and title, on white. */
export function SupportPage({ lang, path, title, children }: { lang: Lang; path: string; title: string; children: ReactNode }) {
  const t = getDictionary(lang);
  const crumbs = [{ name: t.home, path: "/" }, { name: title, path }];
  return (
    <div className="light">
      <div className="wrap py-8 md:py-12">
        <JsonLd data={breadcrumbList(lang, crumbs)} />
        <Breadcrumbs lang={lang} crumbs={crumbs} label={t.breadcrumbs} />
        <h1 className="mt-4 mb-8 text-3xl md:text-5xl">{keep(title)}</h1>
        {children}
      </div>
    </div>
  );
}
