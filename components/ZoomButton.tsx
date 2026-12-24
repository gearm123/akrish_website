"use client";

/* eslint-disable @next/next/no-img-element -- the zoom shows the file itself, at its full size */
import { useRef, useState, type MouseEvent } from "react";
import { versioned } from "@/lib/asset";

/** A button on the picture that opens it large; a tap on the large picture moves closer to that spot. */
export function ZoomButton({ src, alt, label, close }: { src: string; alt: string; label: string; close: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [near, setNear] = useState(false);

  function toggle(event: MouseEvent<HTMLImageElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    setNear(!near);
    requestAnimationFrame(() => {
      const el = scroller.current!;
      // scrollBy from where the spot is now, which works in both writing directions.
      const now = el.querySelector("img")!.getBoundingClientRect();
      const view = el.getBoundingClientRect();
      el.scrollBy(now.left + x * now.width - (view.left + view.width / 2), now.top + y * now.height - (view.top + view.height / 2));
    });
  }

  return (
    <>
      <button
        type="button"
        aria-label={label}
        className="absolute end-3 top-3 z-10 grid size-11 cursor-pointer place-items-center rounded-[3px] bg-[#111] text-white"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4M11 8v6M8 11h6" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        aria-label={alt}
        onClose={() => {
          setOpen(false);
          setNear(false);
        }}
        className="m-auto h-[96dvh] max-h-none w-[96vw] max-w-none bg-white p-0"
      >
        <button type="button" autoFocus aria-label={close} className="absolute end-3 top-3 z-10 grid size-11 cursor-pointer place-items-center rounded-[3px] bg-[#111] text-xl text-white" onClick={() => dialog.current?.close()}>
          <span aria-hidden="true">✕</span>
        </button>
        <div ref={scroller} className="size-full overflow-auto">
          {open && (
            <img src={versioned(src)} alt={alt} onClick={toggle} className={near ? "w-[250%] max-w-none cursor-zoom-out" : "size-full cursor-zoom-in object-contain"} />
          )}
        </div>
      </dialog>
    </>
  );
}
