"use client";

import Image from "@/components/VersionedImage";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { localePath, tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { LogoMark } from "./PhotoSoon";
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
export function RecentlyViewed({ current, slugs, lang, title, photoSoon }: { current: Viewed; slugs: string[]; lang: Lang; title: string; photoSoon: string }) {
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
              {kit.image ? (
                <span className="relative block aspect-[4/3] overflow-hidden bg-panel">
                  <Image src={kit.image} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-contain" />
                </span>
              ) : (
                <span className="flex h-24 flex-col items-center justify-center gap-2 border border-line bg-white">
                  <LogoMark className="w-20" />
                  <span className="text-xs text-muted">{photoSoon}</span>
                </span>
              )}
              <span className="mt-2 block font-bold group-hover:underline">{keep(tr(kit.name, lang))}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
