"use client";

import Image from "next/image";
import { useRef } from "react";

export type Guide = { title: string; image: string; steps: string[]; note?: string };

/** One row of small cards, swiped on smaller screens. A card opens its steps in a dialog, so the page does not move. */
export function InstallGuides({ guides, close }: { guides: Guide[]; close: string }) {
  const dialogs = useRef<(HTMLDialogElement | null)[]>([]);
  return (
    <ul className="no-scrollbar flex snap-x gap-4 overflow-x-auto lg:grid lg:grid-cols-5 lg:overflow-visible">
      {guides.map((guide, i) => (
        <li key={guide.title} className="w-[62%] min-w-0 shrink-0 snap-start sm:w-[36%] lg:w-auto">
          <button type="button" aria-haspopup="dialog" className="group block w-full cursor-pointer text-start focus-visible:-outline-offset-3" onClick={() => dialogs.current[i]?.showModal()}>
            <span className="notch relative block aspect-video overflow-hidden bg-[#111]">
              <Image src={guide.image} alt="" fill sizes="(min-width: 1520px) 272px, (min-width: 1024px) 20vw, 62vw" className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />
            </span>
            <span className="label-caps mt-3 block text-[0.9375rem] group-hover:underline">{guide.title}</span>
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
                <h3 className="text-2xl">{guide.title}</h3>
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
