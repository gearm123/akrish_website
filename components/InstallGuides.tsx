"use client";

import Image from "@/components/VersionedImage";
import { RichLine } from "./Rich";
import { VideoPopup, type PopupVideo } from "./VideoPopup";

export type Guide = { title: string; image: string; steps: string[]; note?: string; video?: PopupVideo };

/** One row of small cards, swiped on smaller screens. A card opens its video and steps in a dialog, so the page does not move. */
type Props = { guides: Guide[]; close: string; video?: PopupVideo & { image: string } };

const card = "group block w-full cursor-pointer text-start focus-visible:-outline-offset-3";
const item = "w-[62%] min-w-0 shrink-0 snap-start sm:w-[36%] lg:w-auto";

function Face({ image, title, play = false }: { image: string; title: string; play?: boolean }) {
  return (
    <>
      <span className="notch relative block aspect-video overflow-hidden bg-[#111]">
        {image && <Image src={image} alt="" fill sizes="(min-width: 1520px) 227px, (min-width: 1024px) 17vw, 62vw" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />}
        {play && (
          <span aria-hidden="true" className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-white text-black">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M7 4l13 8-13 8z" />
            </svg>
          </span>
        )}
      </span>
      <span className="label-caps mt-3 block text-[0.9375rem] group-hover:underline">{title}</span>
    </>
  );
}

export function InstallGuides({ guides, close, video }: Props) {
  return (
    <ul className={`no-scrollbar flex snap-x gap-4 overflow-x-auto lg:grid lg:overflow-visible ${video ? "lg:grid-cols-6" : "lg:grid-cols-5"}`}>
      {video && (
        <li className={item}>
          <VideoPopup video={video} close={close} className={card}>
            <Face image={video.image} title={video.title} play />
          </VideoPopup>
        </li>
      )}
      {guides.map((guide) => (
        <li key={guide.title} className={item}>
          <VideoPopup
            video={guide.video}
            title={guide.title}
            close={close}
            className={card}
            below={
              <div className="p-4">
                <ol className="list-decimal space-y-2 ps-5">
                  {guide.steps.map((step) => <li key={step}><RichLine text={step} /></li>)}
                </ol>
                {guide.note && <p className="mt-4 text-sm text-muted">{guide.note}</p>}
              </div>
            }
          >
            <Face image={guide.image} title={guide.title} play={Boolean(guide.video)} />
          </VideoPopup>
        </li>
      ))}
    </ul>
  );
}
