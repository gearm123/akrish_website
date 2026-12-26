"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { keep } from "@/lib/keep";

/** A YouTube (or other) player, from toEmbed. */
export type PopupVideo = { src: string; tall: boolean; title: string; note: string };

const youtube = "https://www.youtube-nocookie.com";

type Props = {
  /** Without one, the dialog holds only the title and `children` of `below`. */
  video?: PopupVideo;
  title?: string;
  /** Under the video, or alone when it cannot be played. */
  below?: ReactNode;
  close: string;
  className: string;
  children: ReactNode;
};

/**
 * A button that opens the video in a dialog. The player is loaded on opening and
 * removed on closing, so nothing is asked of another site before a click. A YouTube video
 * that reports it cannot be played (removed, private, no embedding) is taken out.
 */
export function VideoPopup({ video, title = video?.title, below, close, className, children }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const isYoutube = Boolean(video?.src.startsWith(youtube));

  // The player tells of its errors by message, once asked to.
  useEffect(() => {
    if (!open) return;
    const hear = (e: MessageEvent) => {
      if (e.origin !== youtube || e.source !== frame.current?.contentWindow) return;
      try {
        if (JSON.parse(e.data).event === "onError") setFailed(true);
      } catch {}
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [open]);

  const listen = () => {
    for (const message of [{ event: "listening" }, { event: "command", func: "addEventListener", args: ["onError"] }]) {
      frame.current?.contentWindow?.postMessage(JSON.stringify(message), youtube);
    }
  };
  const player = video && !failed ? video : undefined;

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
        aria-label={title}
        // A click on the backdrop lands on the dialog itself.
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        // Escape, the X and the backdrop all end here.
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
        // Narrowed on short screens, so the whole player stays in view.
        className={`light m-auto p-0 ${player?.tall ? "w-[min(24rem,94vw)]" : "w-[min(56rem,94vw,max(22rem,calc((100dvh-14rem)*16/9)))]"}`}
      >
        <div>
          <div className="flex items-center justify-between gap-4 p-4">
            <h3 className="text-xl md:text-2xl">{keep(title ?? "")}</h3>
            <button type="button" autoFocus aria-label={close} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-[3px] bg-paper text-xl text-ink" onClick={() => dialog.current?.close()}>
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          {player && (
            <>
              <div className={`bg-black ${player.tall ? "mx-auto aspect-[9/16] h-[min(42rem,calc(100dvh-14rem))] max-w-full" : "aspect-video"}`}>
                {open && (
                  <iframe
                    ref={frame}
                    src={isYoutube ? `${player.src}&enablejsapi=1` : player.src}
                    onLoad={isYoutube ? listen : undefined}
                    title={player.title}
                    allow="autoplay; encrypted-media; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="block size-full border-0"
                  />
                )}
              </div>
              <p className="p-4 text-sm text-muted">{player.note}</p>
            </>
          )}
          {below}
          {/* With nothing else to show, the video's own line stays. */}
          {failed && !below && <p className="p-4">{video?.note}</p>}
        </div>
      </dialog>
    </>
  );
}
