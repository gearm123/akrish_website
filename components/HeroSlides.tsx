"use client";

import Image from "@/components/VersionedImage";
import { useEffect, useRef, useState } from "react";
import type { HeroSlide, HeroSource } from "@/lib/home";

type Props = { slides: HeroSlide[]; alt: string; labels: { pauseSlides: string; playSlides: string } };

const HOLD = 6000;
const DESKTOP = "(min-width: 48rem)";

/**
 * The first slide's picture is in the server HTML and stays the largest paint.
 * The other slides, the zoom and any video start once the page has loaded, and
 * never with reduced motion or data saver.
 */
export function HeroSlides({ slides, alt, labels }: Props) {
  // Null until motion is allowed, then whether the desktop files are the ones to load.
  const [motion, setMotion] = useState<{ wide: boolean } | null>(null);
  const moving = motion !== null;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const shown = moving ? active : 0;

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const update = () => {
      const allowed = !still.matches && !saveData && document.readyState === "complete";
      setMotion(allowed ? { wide: window.matchMedia(DESKTOP).matches } : null);
    };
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
          <Slide
            key={slide.type === "video" ? slide.desktop.mp4 || slide.desktop.webm : slide.src}
            slide={slide}
            source={slide.type === "video" && motion ? (motion.wide ? slide.desktop : slide.mobile) : null}
            alt={i === shown ? alt : ""}
            first={i === 0}
            active={i === shown}
            moving={moving}
            paused={paused}
            alone={slides.length === 1}
          />
        ) : null,
      )}
      {moving && (
        <button
          type="button"
          aria-label={paused ? labels.playSlides : labels.pauseSlides}
          onClick={() => setPaused(!paused)}
          className="tap absolute end-3 bottom-3 z-10 grid size-9 place-items-center rounded-full bg-black/60 text-white md:end-6 md:bottom-6"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <path d={paused ? "M7 4l13 8-13 8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} />
          </svg>
        </button>
      )}
    </>
  );
}

type SlideProps = { slide: HeroSlide; source: HeroSource | null; alt: string; first: boolean; active: boolean; moving: boolean; paused: boolean; alone: boolean };

function Slide({ slide, source, alt, first, active, moving, paused, alone }: SlideProps) {
  const image = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const zoom = useRef<Animation>(null);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(true);
  const isVideo = slide.type === "video";
  // Only the English desktop layout has its headline on the left.
  const mirror = slide.type === "video" && slide.mirror ? "md:ltr:-scale-x-100" : "";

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
    if (active && !paused && inView) video.current?.play().catch(() => {});
    else video.current?.pause();
  }, [active, paused, inView, source]);

  // A video that is scrolled out of view does not play.
  useEffect(() => {
    if (!video.current) return;
    const observer = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting));
    observer.observe(video.current);
    return () => observer.disconnect();
  }, [source]);

  return (
    <div className={`absolute inset-0 -z-20 transition-opacity duration-1000 motion-reduce:transition-none ${active ? "opacity-100" : "opacity-0"}`}>
      {slide.type === "photo" ? (
        <Image
          ref={image}
          src={slide.src}
          alt={alt}
          fill
          // A landscape picture in the tall phone frame is drawn wider than the screen.
          sizes="(min-width: 48rem) 100vw, 220vw"
          loading="eager"
          fetchPriority={first ? "high" : "low"}
          className="object-cover"
        />
      ) : (
        <>
          {/* Plain files: already sized WebP, cached for a year under their hashed names. */}
          <picture>
            <source media={DESKTOP} srcSet={slide.desktop.poster} width={slide.desktop.width} height={slide.desktop.height} />
            <img
              src={slide.mobile.poster}
              width={slide.mobile.width}
              height={slide.mobile.height}
              alt={alt}
              loading="eager"
              fetchPriority={first ? "high" : "low"}
              className={`absolute inset-0 size-full object-cover ${mirror}`}
            />
          </picture>
          {source && (
            <video
              ref={video}
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
              tabIndex={-1}
              onPlaying={() => setPlaying(true)}
              className={`absolute inset-0 size-full object-cover ${mirror} ${playing ? "" : "opacity-0"}`}
            >
              {source.webm && <source src={source.webm} type="video/webm" />}
              {source.mp4 && <source src={source.mp4} type="video/mp4" />}
            </video>
          )}
        </>
      )}
    </div>
  );
}
