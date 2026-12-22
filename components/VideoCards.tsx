"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fill } from "@/lib/i18n";
import type { VideoCard } from "@/lib/media";

type Labels = { play: string; close: string; previous: string; next: string; loading: string; watchOnTikTok: string; newTab: string };
/** `heading` and `action` share the strip's row of arrows. */
type Props = { cards: VideoCard[]; layout: "grid" | "strip"; labelledBy: string; labels: Labels; heading?: ReactNode; action?: ReactNode };

// The size TikTok's embed page is laid out for.
const TIKTOK = { width: 325, height: 740 };

/** Shrinks the whole player to fit the screen, leaving room for the close button and the link. */
const fitScale = () =>
  Math.min(1, (window.innerWidth * 0.94 - 20) / TIKTOK.width, (window.innerHeight * 0.96 - 120) / TIKTOK.height);

function TikTokPlayer({ src, title, loading }: { src: string; title: string; loading: string }) {
  const [scale, setScale] = useState(fitScale);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const update = () => setScale(fitScale());
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <div className="relative mx-auto overflow-hidden" style={{ width: TIKTOK.width * scale, height: TIKTOK.height * scale }}>
      {!ready && (
        <p role="status" className="absolute inset-0 grid place-items-center">
          <span className="label-caps motion-safe:animate-pulse">{loading}</span>
        </p>
      )}
      <iframe
        src={src}
        title={title}
        width={TIKTOK.width}
        height={TIKTOK.height}
        allow="encrypted-media; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => setReady(true)}
        // Pinned left so right-to-left pages scale from the same corner.
        className="absolute top-0 left-0 max-w-none origin-top-left border-0"
        style={{ transform: `scale(${scale})` }}
      />
    </div>
  );
}

const arrow = "grid size-11 place-items-center rounded-full border-2 border-paper hover:bg-paper hover:text-ink";

export function VideoCards({ cards, layout, labelledBy, labels, heading, action }: Props) {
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

  const playBadge = (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M7 4l13 8-13 8z" />
    </svg>
  );

  function face(card: VideoCard) {
    if (strip) {
      return (
        <span className="relative block aspect-[9/16] overflow-hidden rounded-[4px] bg-[#111] text-white">
          {card.thumbnail && <Image src={card.thumbnail} alt="" fill sizes="(min-width: 1024px) 14vw, (min-width: 640px) 25vw, 45vw" className="object-cover" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10" />
          <span aria-hidden="true" className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-white text-black">
            {playBadge}
          </span>
          <span className="absolute inset-x-0 bottom-0 p-3">
            {card.label && <span dir="ltr" className="label-caps block text-[0.625rem] text-white/75 rtl:text-right">{card.label}</span>}
            <span className="mt-1 block text-[0.8125rem] leading-tight font-bold">
              <bdi>{card.title}</bdi>
            </span>
          </span>
        </span>
      );
    }
    return (
      <>
        <span className="notch relative block aspect-video overflow-hidden">
          {card.thumbnail ? (
            <Image
              src={card.thumbnail}
              alt=""
              fill
              sizes="(min-width: 1520px) 462px, (min-width: 768px) 33vw, 100vw"
              className="object-cover"
            />
          ) : (
            <span aria-hidden="true" className="absolute inset-0 grid place-items-center border-b-4 border-accent bg-[#111]">
              <span dir="ltr" className="font-heading text-3xl font-black italic tracking-wider text-white">AKRISH</span>
            </span>
          )}
          <span aria-hidden="true" className="absolute start-3 bottom-6 grid size-11 place-items-center rounded-full bg-white text-black">
            {playBadge}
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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {heading}
          <div className="ms-auto flex items-center gap-2">
            {action}
          {([[-1, labels.previous], [1, labels.next]] as const).map(([step, label]) => (
            <button key={step} type="button" aria-label={label} className={arrow} onClick={() => scroll(step)}>
              <span aria-hidden="true" className={`size-2.5 border-t-2 border-r-2 border-current ${step === 1 ? "rotate-45 rtl:-rotate-[135deg]" : "-rotate-[135deg] rtl:rotate-45"}`} />
            </button>
          ))}
          </div>
        </div>
      )}
      <ul
        ref={list}
        aria-labelledby={labelledBy}
        className={strip ? "no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto motion-safe:scroll-smooth" : "no-scrollbar flex snap-x gap-4 overflow-x-auto md:grid md:grid-cols-3"}
      >
        {cards.map((card, i) => (
          <li key={i} className={strip ? "w-[45%] shrink-0 snap-start sm:w-[calc((100%-2.25rem)/4)] lg:w-[calc((100%-4.5rem)/7)]" : "w-[78%] min-w-0 shrink-0 snap-start md:w-auto"}>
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
        className={`m-auto max-w-none bg-black p-2 text-white ${
          playing?.embed?.tiktok ? "max-h-[98dvh] w-fit min-w-56" : playing?.embed?.tall ? "w-[min(26rem,94vw,45dvh)]" : "w-[min(60rem,94vw,140dvh)]"
        }`}
      >
        <div className="flex justify-end">
          <button type="button" autoFocus aria-label={labels.close} className="p-2 text-xl" onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        {/* Rendered only while open: nothing is requested before the tap, and closing stops the sound. */}
        {playing?.embed?.tiktok ? (
          <>
            <TikTokPlayer key={playing.embed.src} src={playing.embed.src} title={playing.title} loading={labels.loading} />
            <p className="mt-2 text-center">
              <a href={playing.embed.tiktok.watchUrl} target="_blank" rel="noopener noreferrer" className="inline-block py-2 font-bold underline">
                {labels.watchOnTikTok}
                <span className="sr-only"> ({labels.newTab})</span>
              </a>
            </p>
          </>
        ) : (
          playing?.embed && (
            <iframe
              src={playing.embed.src}
              title={playing.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className={`block w-full ${playing.embed.tall ? "aspect-[9/16]" : "aspect-video"}`}
            />
          )
        )}
      </dialog>
    </>
  );
}
