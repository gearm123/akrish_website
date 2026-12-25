"use client";

import { useState } from "react";
import Image from "@/components/VersionedImage";
import { useLoaded } from "@/lib/use-loaded";

type Props = {
  src: string;
  alt: string;
  /** Pictures that may be chosen next. They lie hidden in the same box, so choosing one swaps at once. */
  others: string[];
  sizes: string;
  className: string;
  /** For the picture at the top of its page. */
  priority?: boolean;
  quality?: 60 | 75;
};

/**
 * Fills its (positioned) parent, whose size never depends on the picture. A newly chosen picture
 * replaces the current one only once it has loaded, so the box never flashes empty.
 */
export function StackedImage({ src, alt, others, sizes, className, priority = false, quality = 75 }: Props) {
  const loaded = useLoaded();
  // The pictures that have loaded (or failed, which then shows as failed).
  const [ready, setReady] = useState<ReadonlySet<string>>(new Set());
  const [last, setLast] = useState(src);
  if (src !== last && ready.has(src)) setLast(src);
  const visible = ready.has(src) ? src : last;
  const mark = (each: string) => setReady((set) => (set.has(each) ? set : new Set(set).add(each)));
  const all = [...new Set([src, visible, ...others])].filter(Boolean).sort();
  return all
    .filter((each) => each === src || each === visible || loaded)
    .map((each) => (
      <Image
        key={each}
        src={each}
        alt={each === visible ? alt : ""}
        aria-hidden={each === visible ? undefined : true}
        onLoad={() => mark(each)}
        onError={() => mark(each)}
        fill
        sizes={sizes}
        quality={quality}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? (each === src ? "high" : "low") : "auto"}
        className={`${className} ${each === visible ? "" : "opacity-0"}`}
      />
    ));
}
