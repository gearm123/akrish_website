"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { fill } from "@/lib/i18n";
import type { VideoCard } from "@/lib/media";

type Labels = { play: string; close: string; previous: string; next: string };
type Props = { cards: VideoCard[]; layout: "grid" | "strip"; labelledBy: string; labels: Labels };

const arrow = "grid size-11 place-items-center rounded-full border-2 border-paper hover:bg-paper hover:text-ink";

export function VideoCards({ cards, layout, labelledBy, labels }: Props) {
  const strip = layout === "strip";
  const list = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState<VideoCard | null>(null);

  function scroll(step: 1 | -1) {
    const el = list.current!;
    // In RTL, forward is to the left.
    const forward = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: step * forward * el.clientWidth * 0.8 });
  }

  function face(card: VideoCard) {
    return (
      <>
        <span className={`notch relative block overflow-hidden ${strip ? "aspect-[9/16]" : "aspect-video"}`}>
          <Image
            src={card.thumbnail}
            alt=""
            fill
            sizes={strip ? "(min-width: 768px) 240px, 60vw" : "(min-width: 1440px) 446px, (min-width: 768px) 33vw, 100vw"}
            className="object-cover"
          />
          <span aria-hidden="true" className="absolute start-3 bottom-6 grid size-11 place-items-center rounded-full bg-white text-black">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M7 4l13 8-13 8z" />
            </svg>
          </span>
        </span>
        {card.label && <span className="label-caps mt-3 block text-[0.6875rem] text-muted">{card.label}</span>}
        <span className="label-caps mt-1 block text-[0.9375rem]">
          <bdi>{card.title}</bdi>
        </span>
      </>
    );
  }

  return (
    <>
      {strip && (
        <div className="mb-4 flex justify-end gap-2">
          {([[-1, labels.previous], [1, labels.next]] as const).map(([step, label]) => (
            <button key={step} type="button" aria-label={label} className={arrow} onClick={() => scroll(step)}>
              <span aria-hidden="true" className={`size-2.5 border-t-2 border-r-2 border-current ${step === 1 ? "rotate-45 rtl:-rotate-[135deg]" : "-rotate-[135deg] rtl:rotate-45"}`} />
            </button>
          ))}
        </div>
      )}
      <ul
        ref={list}
        aria-labelledby={labelledBy}
        className={strip ? "flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 motion-safe:scroll-smooth" : "grid gap-4 md:grid-cols-3"}
      >
        {cards.map((card, i) => (
          <li key={i} className={strip ? "w-[60%] shrink-0 snap-start sm:w-60" : "min-w-0"}>
            {card.embed ? (
              <button
                type="button"
                aria-label={fill(labels.play, { title: card.title })}
                className="block w-full text-start focus-visible:-outline-offset-3"
                onClick={(e) => {
                  trigger.current = e.currentTarget;
                  setPlaying(card);
                  dialog.current?.showModal();
                }}
              >
                {face(card)}
              </button>
            ) : (
              face(card)
            )}
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        aria-label={playing?.title}
        // Also fires for Escape. Removing the player stops the sound.
        onClose={() => {
          setPlaying(null);
          trigger.current?.focus();
        }}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className={`m-auto max-w-none bg-black p-2 text-white ${playing?.embed?.tall ? "w-[min(26rem,94vw,45dvh)]" : "w-[min(60rem,94vw,140dvh)]"}`}
      >
        <div className="flex justify-end">
          <button type="button" autoFocus aria-label={labels.close} className="p-2 text-xl" onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        {playing?.embed && (
          <iframe
            src={playing.embed.src}
            title={playing.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className={`block w-full ${playing.embed.tall ? "aspect-[9/16]" : "aspect-video"}`}
          />
        )}
      </dialog>
    </>
  );
}
