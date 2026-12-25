"use client";

import Image from "@/components/VersionedImage";
import { useRef } from "react";
import { VideoPopup, type PopupVideo } from "./VideoPopup";
import { keep } from "@/lib/keep";

export type Guide = { title: string; image: string; steps: string[]; note?: string };

/** One row of small cards, swiped on smaller screens. A card opens its steps in a dialog, so the page does not move. */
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
  const dialogs = useRef<(HTMLDialogElement | null)[]>([]);
  return (
    <ul className={`no-scrollbar flex snap-x gap-4 overflow-x-auto lg:grid lg:overflow-visible ${video ? "lg:grid-cols-6" : "lg:grid-cols-5"}`}>
      {video && (
        <li className={item}>
          <VideoPopup video={video} close={close} className={card}>
            <Face image={video.image} title={video.title} play />
          </VideoPopup>
        </li>
      )}
      {guides.map((guide, i) => (
        <li key={guide.title} className={item}>
          <button type="button" aria-haspopup="dialog" className={card} onClick={() => dialogs.current[i]?.showModal()}>
            <Face image={guide.image} title={guide.title} />
          </button>
          <dialog
            ref={(el) => { dialogs.current[i] = el; }}
            aria-label={guide.title}
            // A click on the backdrop lands on the dialog itself.
            onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
            className="light m-auto w-[min(32rem,92vw)] p-0"
          >
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-2xl">{keep(guide.title)}</h3>
                <button type="button" autoFocus aria-label={close} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-[3px] bg-paper text-xl text-ink" onClick={() => dialogs.current[i]?.close()}>
                  <span aria-hidden="true">✕</span>
                </button>
              </div>
              <ol className="mt-4 list-decimal space-y-2 ps-5">
                {guide.steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
              {guide.note && <p className="mt-4 text-sm text-muted">{guide.note}</p>}
            </div>
          </dialog>
        </li>
      ))}
    </ul>
  );
}
