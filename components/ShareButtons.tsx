"use client";

import { useState } from "react";

export type ShareLabels = { share: string; shareWhatsApp: string; shareFacebook: string; copyLink: string; copied: string; newTab: string };

const button = "flex min-h-11 cursor-pointer items-center rounded-[3px] border border-field px-3 text-sm hover:border-paper";

/** Plain links, so nothing is loaded from either network before a click. */
export function ShareButtons({ url, title, labels }: { url: string; title: string; labels: ShareLabels }) {
  // The address that was copied: after another colour is chosen the button offers to copy again.
  const [copied, setCopied] = useState("");
  const links = [
    { name: labels.shareWhatsApp, href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
    { name: labels.shareFacebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
    } catch {}
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      <p className="label-caps me-1">{labels.share}</p>
      {links.map((link) => (
        <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer" className={button}>
          {link.name}
          <span className="sr-only"> ({labels.newTab})</span>
        </a>
      ))}
      <button type="button" onClick={copy} className={button}>
        {/* Both texts hold the space, so the button keeps its width. */}
        <span aria-live="polite" className="grid text-center">
          <span className={`col-start-1 row-start-1 ${copied === url ? "invisible" : ""}`}>{labels.copyLink}</span>
          <span className={`col-start-1 row-start-1 ${copied === url ? "" : "invisible"}`}>{labels.copied}</span>
        </span>
      </button>
    </div>
  );
}
