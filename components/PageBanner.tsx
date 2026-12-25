import Image from "@/components/VersionedImage";
import type { Crumb } from "@/lib/jsonld";
import type { Lang } from "@/lib/types";
import { Breadcrumbs } from "./Breadcrumbs";
import { keep } from "@/lib/keep";

type Props = {
  lang: Lang;
  crumbs: Crumb[];
  breadcrumbsLabel: string;
  title: string;
  badge?: string;
  text: string;
  /** The text is a one-line template shared by many pages. */
  template?: boolean;
  /** Without one the banner stays plain and dark. */
  image?: string;
};

/** Dark full-width head of the category, brand and model pages. */
export function PageBanner({ lang, crumbs, breadcrumbsLabel, title, badge, text, template, image }: Props) {
  return (
    <header className={`cut-corner dark-texture relative isolate flex min-h-[18.75rem] flex-col justify-end overflow-hidden ${image ? "lg:min-h-96" : ""}`}>
      {/* The photo never sits under the words, so the vehicle stays in view: above them on small screens, beside them on large ones. */}
      {image && (
        <div className="relative h-56 md:h-80 lg:absolute lg:inset-y-0 lg:end-0 lg:-z-10 lg:h-auto lg:w-1/2">
          <Image src={image} alt="" fill loading="eager" fetchPriority="high" sizes="(min-width: 64rem) 50vw, 100vw" className="object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-ink to-transparent to-35% lg:bg-linear-to-r lg:to-40% lg:rtl:bg-linear-to-l" />
        </div>
      )}
      <div className={`wrap py-7 md:py-8 ${image ? "max-lg:pt-3" : ""}`}>
        <Breadcrumbs lang={lang} crumbs={crumbs} label={breadcrumbsLabel} />
        <h1 className={`mt-4 text-3xl md:text-5xl ${image ? "lg:max-w-[48%]" : ""}`}>{keep(title)}</h1>
        {badge && <p className="label-caps mt-3 inline-block bg-accent px-3 py-1 text-ink">{badge}</p>}
        <p data-shared={template || undefined} className={`mt-3 md:text-lg ${image ? "max-w-2xl lg:max-w-[45%]" : "max-w-2xl"}`}>{text}</p>
      </div>
    </header>
  );
}
