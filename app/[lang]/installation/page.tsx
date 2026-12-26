import { content, loadContent } from "@/lib/content/store";
import { notFound } from "next/navigation";
import Image from "@/components/VersionedImage";
import { SupportPage, supportMetadata } from "@/components/SupportPage";
import { VideoPopup } from "@/components/VideoPopup";
import { toEmbed } from "@/lib/embed";
import { getGuides } from "@/lib/guides";
import { isLang } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import { keep } from "@/lib/keep";
import { RichLine } from "@/components/Rich";

export function generateMetadata({ params }: PageProps<"/[lang]/installation">) {
  return supportMetadata(params, "/installation", "installation");
}

const cover = "notch relative block aspect-video w-full overflow-hidden bg-[#111] focus-visible:-outline-offset-3 [button&]:cursor-pointer";

const Play = () => (
  <span aria-hidden="true" className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-white text-black">
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
  </span>
);

export default async function InstallationPage({ params }: PageProps<"/[lang]/installation">) {
  await loadContent();
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);
  const { guides, video } = getGuides(lang);
  const installVideo = content().videos.install;

  return (
    <SupportPage lang={lang} path="/installation" title={t.support.installation.title}>
      <p data-shared className="max-w-2xl text-lg">{t.product.installText}</p>
      {video && (
        <section aria-labelledby="video" className="mt-8 max-w-xl">
          <h2 id="video" className="mb-4 text-2xl">{keep(video.title)}</h2>
          <VideoPopup video={video} close={t.guides.close} className={cover}>
            {video.image && <Image src={video.image} alt="" fill sizes="(min-width: 640px) 36rem, 100vw" className="object-cover" />}
            <Play />
            <span className="sr-only">{video.title}</span>
          </VideoPopup>
          <p className="mt-2 text-sm text-muted">{video.note}</p>
        </section>
      )}
      {toEmbed(installVideo) && (
        <a href={installVideo} target="_blank" rel="noopener noreferrer" className="btn mt-6">
          {t.installBanner.title}
          <span className="sr-only"> ({t.media.newTab})</span>
        </a>
      )}
      <section aria-labelledby="guides" className="mt-12">
        <h2 id="guides" className="mb-6 border-b border-paper pb-3 text-2xl md:text-3xl">{t.guides.title}</h2>
        <ol className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((guide) => (
            <li key={guide.title}>
              {guide.video ? (
                <VideoPopup
                  video={guide.video}
                  close={t.guides.close}
                  className={cover}
                  // The steps again, under the player and in its place if the video is gone.
                  below={
                    <div data-shared className="p-4">
                      <ol className="list-decimal space-y-2 ps-5">
                        {guide.steps.map((step) => <li key={step}><RichLine text={step} /></li>)}
                      </ol>
                    </div>
                  }
                >
                  {guide.image && <Image src={guide.image} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />}
                  <Play />
                  <span className="sr-only">{guide.title}</span>
                </VideoPopup>
              ) : guide.image && (
                <span className={cover}>
                  <Image src={guide.image} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                </span>
              )}
              <h3 className="mt-4 text-xl">{keep(guide.title)}</h3>
              {/* The home page shows the same steps. */}
              <div data-shared>
                <ol className="mt-3 list-decimal space-y-2 ps-5">
                  {guide.steps.map((step) => <li key={step}><RichLine text={step} /></li>)}
                </ol>
              </div>
              {guide.note && <p data-shared className="mt-3 text-sm text-muted">{guide.note}</p>}
            </li>
          ))}
        </ol>
      </section>
    </SupportPage>
  );
}
