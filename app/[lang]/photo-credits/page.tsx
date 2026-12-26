import { content, loadContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SupportPage } from "@/components/SupportPage";
import { fill, isLang } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/photo-credits">): Promise<Metadata> {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { title, description } = t.photoCredits;
  return buildMetadata({ lang, path: "/photo-credits", title: fill(t.listing.metaTitle, { name: title }), description, noindex: true });
}

/** The authors and licences of the photos the site shows, crops or draws on, as their licences ask. */
export default async function PhotoCreditsPage({ params }: PageProps<"/[lang]/photo-credits">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { vehiclePhotos: photos, partPhotos: parts, demoSources: demo } = content();
  type Credit = { title: string; author: string; licence: string; licenceUrl: string; link: string; cropped?: boolean; edited?: boolean };
  const all: Credit[] = [
    ...Object.values(photos),
    ...Object.values(parts).map((photo) => ({ ...photo, cropped: true })),
    ...Object.values(demo).map((photo) => ({ ...photo, edited: true })),
  ];
  // A photo used in several places is credited once, with everything done to it. The business's own have no credit.
  const rows = all.filter((photo) => photo.link).reduce((found, photo) => {
    const before = found.get(photo.link);
    return found.set(photo.link, { ...photo, cropped: before?.cropped || photo.cropped, edited: before?.edited || photo.edited });
  }, new Map<string, Credit>());

  return (
    <SupportPage lang={lang} path="/photo-credits" title={t.photoCredits.title}>
      <p className="mb-6 max-w-3xl">{t.photoCredits.intro}</p>
      {/* Names and titles as their authors wrote them. */}
      <div data-shared dir="ltr">
        <ul className="max-w-3xl divide-y divide-line border-y border-line text-sm break-words">
          {[...rows.values()].map((photo) => (
            <li key={photo.link} className="py-3">
              <a href={photo.link} target="_blank" rel="noopener noreferrer" className="tap-text font-bold underline">
                <bdi>{photo.title}</bdi>
              </a>
              {" · "}
              <bdi>{photo.author}</bdi>
              {" · "}
              {photo.licenceUrl ? (
                <a href={photo.licenceUrl} target="_blank" rel="noopener noreferrer" className="tap-text underline">{photo.licence}</a>
              ) : (
                photo.licence
              )}
              {photo.cropped && <span className="text-muted"> · cropped</span>}
              {photo.edited && <span className="text-muted"> · edited</span>}
            </li>
          ))}
        </ul>
      </div>
    </SupportPage>
  );
}
