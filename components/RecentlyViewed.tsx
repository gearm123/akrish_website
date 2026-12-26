"use client";

import Image from "@/components/VersionedImage";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { localePath, tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { drawing, isPhoto } from "@/lib/picture-kind";
import { addViewed, pruneViewed, toViewed, type Viewed } from "@/lib/viewed";
import { keep } from "@/lib/keep";

const storageKey = "akrish-viewed";
const changed = "akrish:viewed";
const none: Viewed[] = [];

let raw: string | null = null;
let list = none;

function read() {
  let next = raw;
  try {
    next = window.localStorage.getItem(storageKey);
  } catch {}
  // The same array for the same text, or React would render forever.
  if (next !== raw) {
    raw = next;
    try {
      list = toViewed(JSON.parse(next ?? "[]"));
    } catch {
      list = none;
    }
  }
  return list;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changed, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changed, onChange);
  };
}

/** Remembers this page and shows the ones seen before it; nothing at all on a first visit. */
export function RecentlyViewed({ current, slugs, lang, title }: { current: Viewed; slugs: string[]; lang: Lang; title: string }) {
  const seen = useSyncExternalStore(subscribe, read, () => none);
  const entry = JSON.stringify(current);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(addViewed(pruneViewed(read(), slugs), JSON.parse(entry))));
      window.dispatchEvent(new Event(changed));
    } catch {}
  }, [entry, slugs]);

  const others = pruneViewed(seen, slugs).filter((v) => v.slug !== current.slug).slice(0, 4);
  if (others.length === 0) return null;
  return (
    <section aria-labelledby="recent" className="mx-auto mt-16 max-w-[88.75rem]">
      <h2 id="recent" className="mb-6 border-b border-paper pb-3 text-2xl">{title}</h2>
      <ul className="grid grid-cols-2 items-start gap-4 lg:grid-cols-4">
        {others.map((kit) => (
          <li key={kit.slug} className="min-w-0">
            <Link href={localePath(lang, `/kits/${kit.slug}`)} className="group block">
              <span className="relative block aspect-[4/3] overflow-hidden bg-panel">
                {/* A visit saved before every product had a picture holds none. */}
                <Image src={kit.image || drawing("sticker-set")} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className={isPhoto(kit.image) ? "object-cover" : "object-contain"} />
              </span>
              <span className="mt-2 block font-bold group-hover:underline">{keep(tr(kit.name, lang))}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
