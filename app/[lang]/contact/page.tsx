import { content, loadContent } from "@/lib/content/store";
import { notFound } from "next/navigation";
import { SocialLinks } from "@/components/SocialLinks";
import { SupportPage, supportMetadata } from "@/components/SupportPage";
import { businessInfo } from "@/lib/business";
import { isLang, tr } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { socialItems } from "@/lib/media";

export function generateMetadata({ params }: PageProps<"/[lang]/contact">) {
  return supportMetadata(params, "/contact", "contact");
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { addressLine, mapsUrl, phone, phoneHref } = businessInfo();
  const { social } = content();
  const card = "notch bg-panel p-6 md:p-8";

  return (
    <SupportPage lang={lang} path="/contact" title={t.support.contact.title}>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <li className={card}>
          <h2 className="text-xl">{t.footer.phoneLabel}</h2>
          <a href={phoneHref} dir="ltr" className="mt-3 inline-block py-2 text-2xl font-bold hover:underline">{phone}</a>
        </li>
        <li className={card}>
          <h2 className="text-xl">{t.support.contact.whatsapp}</h2>
          <a data-wa-avoid href={social.whatsapp} target="_blank" rel="noopener noreferrer" className="btn mt-4">
            {t.media.chat}
            <span className="sr-only"> ({t.media.newTab})</span>
          </a>
        </li>
        <li className={card}>
          <h2 className="text-xl">{t.footer.addressLabel}</h2>
          <p data-shared className="mt-3 text-lg">{tr(addressLine, lang)}</p>
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn mt-4">
            {t.support.contact.map}
            <span className="sr-only"> ({t.media.newTab})</span>
          </a>
        </li>
        <li className={card}>
          <h2 className="text-xl">{t.media.social}</h2>
          <SocialLinks items={socialItems().filter((item) => item.href)} labels={t.media} className="mt-4 [&_a]:size-11 [&_svg]:size-6" />
        </li>
      </ul>
    </SupportPage>
  );
}
