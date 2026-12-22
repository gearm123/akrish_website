"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { fill } from "@/lib/i18n";

export type Choice = { id: string; name: string };
type Props = {
  materials: Choice[];
  finishes: Choice[];
  /** The flat kit first, then installed photos. */
  images: { src: string; alt: string }[];
  labels: { material: string; finish: string; gallery: string; showImage: string; preview: string; addToCart: string };
  /** Server-rendered text above and below the selectors. */
  intro: ReactNode;
  children: ReactNode;
};

const chip =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-[3px] border border-field px-3 has-checked:border-paper has-checked:bg-paper has-checked:text-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-focus)";

export function KitConfigurator({ materials, finishes, images, labels, intro, children }: Props) {
  const [material, setMaterial] = useState(materials[0]?.id);
  const [finish, setFinish] = useState(finishes[0]?.id);
  const [view, setView] = useState(0);
  // The flat artwork is shown whole; photos fill the frame.
  const fit = (index: number) => (index === 0 ? "object-contain" : "object-cover");

  function group(legend: string, field: string, choices: Choice[], selected: string | undefined, onSelect: (id: string) => void) {
    if (choices.length === 0) return null;
    return (
      <fieldset className="mt-6">
        <legend className="label-caps mb-2">{legend}</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map((c) => (
            <label key={c.id} className={chip}>
              <input type="radio" name={field} value={c.id} checked={c.id === selected} onChange={() => onSelect(c.id)} className="sr-only" />
              {c.name}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div className="mt-6 grid gap-8 md:grid-cols-2">
      <div className="min-w-0 self-start">
        {/* The box keeps its shape, so switching pictures moves nothing. */}
        <div className="notch relative aspect-[4/3] overflow-hidden bg-panel">
          <Image
            key={view}
            src={images[view].src}
            alt={images[view].alt}
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1440px) 664px, (min-width: 768px) 50vw, 100vw"
            className={fit(view)}
          />
        </div>
        {images.length > 1 && (
          <ul aria-label={labels.gallery} className="mt-3 grid grid-cols-4 gap-3">
            {images.map((image, i) => (
              <li key={image.src}>
                <button
                  type="button"
                  aria-label={fill(labels.showImage, { number: String(i + 1) })}
                  aria-pressed={i === view}
                  onClick={() => setView(i)}
                  className="relative block aspect-[4/3] w-full border-2 border-transparent bg-panel aria-pressed:border-paper"
                >
                  <Image src={image.src} alt="" fill sizes="(min-width: 1440px) 157px, (min-width: 768px) 12vw, 25vw" className={fit(i)} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-muted">{labels.preview}</p>
      </div>
      <div className="min-w-0">
        {intro}
        {group(labels.material, "material", materials, material, setMaterial)}
        {group(labels.finish, "finish", finishes, finish, setFinish)}
        <button type="button" disabled className="label-caps mt-8 h-14 w-full cursor-not-allowed rounded-[3px] bg-panel text-sm text-muted">
          {labels.addToCart}
        </button>
        {children}
      </div>
    </div>
  );
}
