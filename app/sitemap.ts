import { loadContent } from "@/lib/content/store";
import type { MetadataRoute } from "next";
import { getBrands, getCategories, getKitDetails, getKits, getModels } from "@/lib/catalog";
import { hasEnglish, langs } from "@/lib/i18n";
import { hasOwnContent, quotedCategories } from "@/lib/model-content";
import { absoluteUrl, languageAlternates } from "@/lib/seo";
import { supportPaths } from "@/lib/support";

/** Categories with anything in them or offered by quote; brands and kits where real kits exist; models also with text of their own. */
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await loadContent();
  const pages: { path: string; english: boolean }[] = [{ path: "/", english: true }, ...supportPaths.map((path) => ({ path, english: true }))];

  for (const c of await getCategories()) {
    if (quotedCategories.has(c.id) || (await getKits({ categoryId: c.id })).length > 0) {
      pages.push({ path: `/${c.slug}`, english: hasEnglish(c.name, c.description, c.seoTitle, c.seoDescription) });
    }
    for (const b of await getBrands(c.id)) {
      if ((await getKits({ categoryId: c.id, brandId: b.id })).some((k) => !k.isSample && !k.general)) {
        pages.push({ path: `/${c.slug}/${b.slug}`, english: hasEnglish(c.name, b.name, b.description) });
      }
      for (const m of await getModels({ categoryId: c.id, brandId: b.id })) {
        if (!hasOwnContent(m.id, await getKits({ modelId: m.id }))) continue;
        pages.push({ path: `/${c.slug}/${b.slug}/${m.slug}`, english: hasEnglish(c.name, b.name, m.name, m.description) });
      }
    }
  }
  for (const { slug } of await getKits()) {
    const { kit } = (await getKitDetails(slug))!;
    if (kit.isSample) continue;
    pages.push({ path: `/kits/${slug}`, english: hasEnglish(kit.name, kit.description, kit.seoTitle, kit.seoDescription) });
  }

  return pages.flatMap(({ path, english }) =>
    langs
      .filter((lang) => lang === "he" || english)
      .map((lang) => ({ url: absoluteUrl(lang, path), alternates: { languages: languageAlternates(path, english) } })),
  );
}
