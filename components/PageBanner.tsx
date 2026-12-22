import Image from "next/image";
import type { Crumb } from "@/lib/jsonld";
import type { Lang } from "@/lib/types";
import { Breadcrumbs } from "./Breadcrumbs";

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
    <header className="cut-corner dark-texture isolate flex min-h-[18.75rem] items-end overflow-hidden">
      {image && (
        <>
          <Image src={image} alt="" fill loading="eager" fetchPriority="high" sizes="100vw" className="-z-20 object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/60 to-black/35" />
        </>
      )}
      <div className="wrap py-7 md:py-8">
        <Breadcrumbs lang={lang} crumbs={crumbs} label={breadcrumbsLabel} />
        <h1 className="mt-4 text-3xl md:text-5xl">{title}</h1>
        {badge && <p className="label-caps mt-3 inline-block bg-accent px-3 py-1 text-ink">{badge}</p>}
        <p data-shared={template || undefined} className="mt-3 max-w-2xl md:text-lg">{text}</p>
      </div>
    </header>
  );
}
