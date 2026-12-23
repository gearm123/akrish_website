"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { fill } from "@/lib/i18n";
import type { VideoCard } from "@/lib/media";

type Labels = { play: string; previous: string; next: string; watchOnTikTok: string; newTab: string };
/** `heading` and `action` share the strip's row of arrows. */
type Props = { cards: VideoCard[]; layout: "grid" | "strip"; labelledBy: string; labels: Labels; heading?: ReactNode; action?: ReactNode };

const arrow = "grid size-11 place-items-center rounded-full border-2 border-paper hover:bg-paper hover:text-ink";

export function VideoCards({ cards, layout, labelledBy, labels, heading, action }: Props) {
  const strip = layout === "strip";
  const list = useRef<HTMLUListElement>(null);

  function scroll(step: 1 | -1) {
    const el = list.current!;
    // In RTL, forward is to the left.
    const forward = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: step * forward * el.clientWidth * 0.8 });
  }

  /** TikTok's note for its videos, a play triangle for any other. Nothing without a video. */
  const badge = (card: VideoCard, place: string) =>
    card.link && (
      <span aria-hidden="true" className={`absolute grid size-11 place-items-center rounded-full bg-white text-black ${place}`}>
        {card.link.tiktok ? (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 4v11.5a4 4 0 1 1-4-4M14 4c.4 2.8 2.3 4.6 5 4.9" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M7 4l13 8-13 8z" />
          </svg>
        )}
      </span>
    );

  function face(card: VideoCard) {
    if (strip) {
      return (
        <span className="relative block aspect-[9/16] overflow-hidden rounded-[4px] bg-[#111] text-white">
          {card.thumbnail && <Image src={card.thumbnail} alt="" fill sizes="(min-width: 1024px) 14vw, (min-width: 640px) 25vw, 45vw" className="object-cover" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10" />
          {badge(card, "top-1/2 left-1/2 -translate-1/2")}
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
          {badge(card, "start-3 bottom-6")}
        </span>
        {card.label && <span className="label-caps mt-3 block text-[0.6875rem] text-muted">{card.label}</span>}
        <span className="label-caps mt-1 block text-[0.9375rem]">
          <bdi>{card.title}</bdi>
        </span>
        {card.steps && (
          <>
            <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm">
              {card.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
            <span className="mt-2 block text-sm text-muted">{card.note}</span>
          </>
        )}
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
            {card.link ? (
              <a
                href={card.link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${card.link.tiktok ? `${labels.watchOnTikTok}: ${card.title}` : fill(labels.play, { title: card.title })} (${labels.newTab})`}
                className="block w-full focus-visible:-outline-offset-3"
              >
                {face(card)}
              </a>
            ) : (
              face(card)
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
