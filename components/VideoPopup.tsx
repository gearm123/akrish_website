"use client";

import { useRef, useState, type ReactNode } from "react";
import { keep } from "@/lib/keep";

/** A YouTube (or other) player, from toEmbed. */
export type PopupVideo = { src: string; tall: boolean; title: string; note: string };

/**
 * A button that opens the video in a dialog. The player is loaded on opening and
 * removed on closing, so nothing is asked of another site before a click.
 */
export function VideoPopup({ video, close, className, children }: { video: PopupVideo; close: string; className: string; children: ReactNode }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        className={className}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-label={video.title}
        // A click on the backdrop lands on the dialog itself.
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        // Escape, the X and the backdrop all end here.
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        // Narrowed on short screens, so the whole player stays in view.
        className={`light m-auto p-0 ${video.tall ? "w-[min(24rem,94vw)]" : "w-[min(56rem,94vw,max(22rem,calc((100dvh-14rem)*16/9)))]"}`}
      >
        <div>
          <div className="flex items-center justify-between gap-4 p-4">
            <h3 className="text-xl md:text-2xl">{keep(video.title)}</h3>
            <button type="button" autoFocus aria-label={close} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-[3px] bg-paper text-xl text-ink" onClick={() => dialog.current?.close()}>
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          <div className={`bg-black ${video.tall ? "mx-auto aspect-[9/16] h-[min(42rem,calc(100dvh-14rem))] max-w-full" : "aspect-video"}`}>
            {open && (
              <iframe
                src={video.src}
                title={video.title}
                allow="autoplay; encrypted-media; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                className="block size-full border-0"
              />
            )}
          </div>
          <p className="p-4 text-sm text-muted">{video.note}</p>
        </div>
      </dialog>
    </>
  );
}
