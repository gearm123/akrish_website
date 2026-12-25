"use client";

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

/** Fills its (positioned) parent, whose size never depends on the picture. */
export function StackedImage({ src, alt, others, sizes, className, priority = false, quality = 75 }: Props) {
  const loaded = useLoaded();
  const all = [...new Set([src, ...others])].filter(Boolean).sort();
  return all
    .filter((each) => each === src || loaded)
    .map((each) => (
      <Image
        key={each}
        src={each}
        alt={each === src ? alt : ""}
        aria-hidden={each === src ? undefined : true}
        fill
        sizes={sizes}
        quality={quality}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? (each === src ? "high" : "low") : "auto"}
        className={`${className} transition-opacity duration-200 motion-reduce:transition-none ${each === src ? "" : "opacity-0"}`}
      />
    ));
}
