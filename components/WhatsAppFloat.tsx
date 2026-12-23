"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * The floating circle. It steps aside while it would cover a button marked data-wa-avoid;
 * open drawers and the zoom hide it in globals.css. On phones it also leaves while the page
 * is scrolled down, and comes back on the way up or at the top.
 */
export function WhatsAppFloat({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  const link = useRef<HTMLAnchorElement>(null);
  const [covering, setCovering] = useState(false);
  const [down, setDown] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const turn = () => {
      const y = window.scrollY;
      // Small jitters do not count as a change of direction.
      if (y > 8 && Math.abs(y - last) < 4) return;
      setDown(y > 8 && y > last);
      last = y;
    };
    window.addEventListener("scroll", turn, { passive: true });
    return () => window.removeEventListener("scroll", turn);
  }, []);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const own = link.current!.getBoundingClientRect();
        // A margin of 8px, so it is gone before it touches.
        setCovering([...document.querySelectorAll("[data-wa-avoid]")].some((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.left < own.right + 8 && r.right > own.left - 8 && r.top < own.bottom + 8 && r.bottom > own.top - 8;
        }));
      });
    };
    check();
    // Pages and cart lines change the layout without a scroll.
    const observer = new ResizeObserver(check);
    observer.observe(document.body);
    // Capture, so that rows scrolled sideways count too.
    document.addEventListener("scroll", check, { passive: true, capture: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("scroll", check, { capture: true });
      window.removeEventListener("resize", check);
    };
  }, []);

  return (
    <a
      ref={link}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={`whatsapp-float group fixed end-[calc(20px+env(safe-area-inset-right))] bottom-[calc(20px+env(safe-area-inset-bottom))] z-30 grid size-13 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_4px_14px_rgb(0_0_0/0.3)] transition-[scale,opacity,visibility] hover:scale-108 motion-reduce:transition-none md:size-14 rtl:end-[calc(20px+env(safe-area-inset-left))] ${covering ? "invisible opacity-0 transition-none" : down ? "max-md:invisible max-md:opacity-0" : ""}`}
    >
      {children}
      <span aria-hidden="true" className="pointer-events-none absolute end-full me-3 hidden rounded-[3px] bg-[#111] px-3 py-1.5 text-sm whitespace-nowrap text-white shadow-lg md:group-hover:block md:group-focus-visible:block">
        {label}
      </span>
    </a>
  );
}
