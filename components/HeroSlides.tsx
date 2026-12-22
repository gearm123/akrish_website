"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { HeroSlide } from "@/lib/home";

type Props = { slides: HeroSlide[]; alt: string; labels: { pauseSlides: string; playSlides: string } };

const HOLD = 6000;

/**
 * The first slide's picture is in the server HTML and stays the largest paint.
 * The other slides, the zoom and any video start once the page has loaded, and
 * never with reduced motion.
 */
export function HeroSlides({ slides, alt, labels }: Props) {
  const [moving, setMoving] = useState(false);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const shown = moving ? active : 0;

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMoving(!still.matches && document.readyState === "complete");
    if (document.readyState === "complete") queueMicrotask(update);
    else window.addEventListener("load", update);
    still.addEventListener("change", update);
    return () => {
      window.removeEventListener("load", update);
      still.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!moving || paused || slides.length < 2) return;
    const timer = setTimeout(() => setActive((i) => (i + 1) % slides.length), HOLD);
    return () => clearTimeout(timer);
  }, [active, moving, paused, slides.length]);

  return (
    <>
      {slides.map((slide, i) =>
        i === 0 || moving ? (
          <Slide key={slide.src} slide={slide} alt={i === shown ? alt : ""} first={i === 0} active={i === shown} moving={moving} paused={paused} alone={slides.length === 1} />
        ) : null,
      )}
      {moving && (
        <button
          type="button"
          aria-label={paused ? labels.playSlides : labels.pauseSlides}
          onClick={() => setPaused(!paused)}
          className="absolute end-4 bottom-28 z-10 grid size-11 place-items-center rounded-full bg-black/60 text-white md:end-10 md:bottom-24"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d={paused ? "M7 4l13 8-13 8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} />
          </svg>
        </button>
      )}
    </>
  );
}

type SlideProps = { slide: HeroSlide; alt: string; first: boolean; active: boolean; moving: boolean; paused: boolean; alone: boolean };

function Slide({ slide, alt, first, active, moving, paused, alone }: SlideProps) {
  const image = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const zoom = useRef<Animation>(null);
  const [playing, setPlaying] = useState(false);
  const isVideo = slide.type === "video";

  // A new zoom each time the slide comes up. The old one holds while it fades out.
  useEffect(() => {
    if (!active || !moving || isVideo) return;
    const animation = image.current!.animate([{ scale: 1 }, { scale: 1.12 }], {
      duration: HOLD + 1000,
      fill: "forwards",
      // A single slide never changes, so it breathes in and out.
      ...(alone ? { iterations: Infinity, direction: "alternate" as const } : {}),
    });
    zoom.current = animation;
    return () => {
      // Cancelled a little later, so the outgoing picture does not jump mid-fade.
      setTimeout(() => animation.cancel(), 1000);
    };
  }, [active, moving, alone, isVideo]);

  useEffect(() => {
    if (paused) zoom.current?.pause();
    else if (zoom.current?.playState === "paused") zoom.current.play();
    if (active && !paused) video.current?.play().catch(() => {});
    else video.current?.pause();
  }, [active, paused, moving]);

  return (
    <div className={`absolute inset-0 -z-20 transition-opacity duration-1000 motion-reduce:transition-none ${active ? "opacity-100" : "opacity-0"}`}>
      <Image
        ref={image}
        src={slide.type === "video" ? slide.poster : slide.src}
        alt={alt}
        fill
        // A landscape picture in the tall phone frame is drawn wider than the screen.
        sizes="(min-width: 48rem) 100vw, 220vw"
        loading="eager"
        fetchPriority={first ? "high" : "low"}
        className="object-cover"
      />
      {slide.type === "video" && moving && (
        <video
          ref={video}
          src={slide.src}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          className={`absolute inset-0 size-full object-cover ${playing ? "" : "opacity-0"}`}
        />
      )}
    </div>
  );
}
