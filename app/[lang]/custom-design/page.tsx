import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "@/components/VersionedImage";
import { SupportPage, supportMetadata } from "@/components/SupportPage";
import { demoRenders } from "@/data/demo-renders";
import { whatsappNumber } from "@/data/site-media";
import { whatsappHref } from "@/lib/cart-message";
import { getKits } from "@/lib/catalog";
import { getDictionary, isLang, localePath, tr } from "@/lib/i18n";
import { keep } from "@/lib/keep";
import { siteLive } from "@/lib/seo";

export function generateMetadata({ params }: PageProps<"/[lang]/custom-design">) {
  return supportMetadata(params, "/custom-design", "custom");
}

export default async function CustomDesignPage({ params }: PageProps<"/[lang]/custom-design">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const text = t.support.custom;
  // One sample design to a vehicle; the sample pictures go once the site is live.
  const designs = siteLive ? [] : (await getKits()).filter((kit) => kit.isSample && demoRenders[kit.designCode] && kit.variants.length > 1);
  const examples = [...new Map(designs.map((kit) => [kit.modelIds[0], kit])).values()].slice(0, 6);
  const button = (
    <a data-wa-avoid href={whatsappHref(whatsappNumber, text.message)} target="_blank" rel="noopener noreferrer" className="btn mt-8">
      {text.cta}
      <span className="sr-only"> ({t.media.newTab})</span>
    </a>
  );

  return (
    <SupportPage lang={lang} path="/custom-design" title={text.title}>
      <section aria-labelledby="steps">
        <h2 id="steps" className="mb-6 border-b border-paper pb-3 text-2xl">{text.stepsTitle}</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {text.steps.map((step, i) => (
            <li key={step.title} className="notch bg-panel p-6">
              <p aria-hidden="true" className="text-sm font-black tracking-widest">{`0${i + 1}`}</p>
              <h3 className="mt-2 text-xl">{keep(step.title)}</h3>
              <p className="mt-3">{step.text}</p>
            </li>
          ))}
        </ol>
        {button}
      </section>
      {examples.length > 0 && (
        <section aria-labelledby="examples" className="mt-12">
          <h2 id="examples" className="mb-6 border-b border-paper pb-3 text-2xl">{text.examples}</h2>
          <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {examples.map((kit) => {
              const demo = demoRenders[kit.designCode];
              return (
                <li key={kit.slug} data-shared>
                  <Link href={localePath(lang, `/kits/${kit.slug}`)} className="group block">
                    <span className="relative block aspect-[4/3] border border-line bg-white">
                      <Image src={kit.variants[0].image} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-contain" />
                      <span className="label-caps absolute start-3 top-3 bg-paper px-2.5 py-1 text-xs text-ink">{t.kit.sample}</span>
                    </span>
                    <span className="mt-3 block font-bold group-hover:underline">{keep(tr(kit.name, lang))}</span>
                  </Link>
                  {demo.tinted && <p className="mt-1 text-xs text-muted">{t.product.previewParts}</p>}
                  {demo.credit && <p dir="ltr" className="mt-1 text-xs text-muted rtl:text-right">{demo.credit}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </SupportPage>
  );
}
