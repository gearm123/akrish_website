"use client";

import { useEffect, useRef, useState } from "react";

type Props = { mp4?: string; webm?: string; labels: { pauseVideo: string; playVideo: string } };

/** Sits over the poster image, which stays the largest paint. */
export function HeroVideo({ mp4, webm, labels }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const update = () => setLoad(!still.matches && !saveData && document.readyState === "complete");
    if (document.readyState === "complete") queueMicrotask(update);
    else window.addEventListener("load", update);
    still.addEventListener("change", update);
    return () => {
      window.removeEventListener("load", update);
      still.removeEventListener("change", update);
    };
  }, []);

  if (!load) return null;

  return (
    <>
      <video
        ref={video}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => { setReady(true); setPaused(false); }}
        onPause={() => setPaused(true)}
        className={`absolute inset-0 -z-20 size-full object-cover ${ready ? "" : "opacity-0"}`}
      >
        {webm && <source src={webm} type="video/webm" />}
        {mp4 && <source src={mp4} type="video/mp4" />}
      </video>
      {ready && (
        <button
          type="button"
          aria-label={paused ? labels.playVideo : labels.pauseVideo}
          onClick={() => (video.current?.paused ? video.current.play() : video.current?.pause())}
          className="absolute end-4 bottom-4 grid size-11 place-items-center rounded-full bg-black/60 text-white md:end-10"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d={paused ? "M7 4l13 8-13 8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} />
          </svg>
        </button>
      )}
    </>
  );
}
