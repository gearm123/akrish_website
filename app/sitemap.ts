import type { MetadataRoute } from "next";
import { getBrands, getCategories, getKitDetails, getKits, getModels } from "@/lib/catalog";
import { hasEnglish, langs } from "@/lib/i18n";
import { absoluteUrl, languageAlternates } from "@/lib/seo";

/** Categories with anything in them; brands, models and kits only where real kits exist. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: { path: string; english: boolean }[] = [{ path: "/", english: true }];

  for (const c of await getCategories()) {
    if ((await getKits({ categoryId: c.id })).length === 0) continue;
    pages.push({ path: `/${c.slug}`, english: hasEnglish(c.name, c.description, c.seoTitle, c.seoDescription) });
    for (const b of await getBrands(c.id)) {
      if (!(await getKits({ categoryId: c.id, brandId: b.id })).some((k) => !k.isSample && !k.general)) continue;
      pages.push({ path: `/${c.slug}/${b.slug}`, english: hasEnglish(c.name, b.name, b.description) });
      for (const m of await getModels({ categoryId: c.id, brandId: b.id })) {
        if (!(await getKits({ modelId: m.id })).some((k) => !k.isSample && !k.general)) continue;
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
