import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SupportPage } from "@/components/SupportPage";
import photos from "@/data/vehicle-photos.json";
import { fill, getDictionary, isLang } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/photo-credits">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { title, description } = t.photoCredits;
  return buildMetadata({ lang, path: "/photo-credits", title: fill(t.listing.metaTitle, { name: title }), description, noindex: true });
}

/** The authors and licences of the vehicle photos, as their licences ask. */
export default async function PhotoCreditsPage({ params }: PageProps<"/[lang]/photo-credits">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const all = Object.values(photos as Record<string, { src: string; title: string; author: string; licence: string; licenceUrl: string; link: string; cropped: boolean }>);
  // A photo shown for several models is credited once.
  const rows = [...new Map(all.map((photo) => [photo.src, photo])).values()];

  return (
    <SupportPage lang={lang} path="/photo-credits" title={t.photoCredits.title}>
      <p className="mb-6 max-w-3xl">{t.photoCredits.intro}</p>
      {/* Names and titles as their authors wrote them. */}
      <div data-shared dir="ltr">
        <ul className="max-w-3xl divide-y divide-line border-y border-line text-sm break-words">
          {rows.map((photo) => (
            <li key={photo.src} className="py-3">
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
            </li>
          ))}
        </ul>
      </div>
    </SupportPage>
  );
}
