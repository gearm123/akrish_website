"use client";

import Link from "next/link";
import { useState } from "react";

export type FooterGroup = { id: string; name: string; href: string; links: { name: string; href: string }[] };

type Props = { groups: FooterGroup[]; labels: { showAll: string; showLess: string } };

/** One link per menu group. The rest stay in the HTML, hidden until asked for. */
export function FooterCategories({ groups, labels }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul id="footer-categories" className={`mt-4 ${open ? "columns-2 gap-4" : ""}`}>
        {groups.map((group) => (
          <li key={group.id} className="break-inside-avoid">
            <Link href={group.href} className="label-caps block py-1 max-lg:py-[0.7rem] hover:underline">
              {group.name}
            </Link>
            {group.links.length > 0 && (
              <ul hidden={!open} className="pb-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="block py-0.5 max-lg:py-2.5 text-sm text-muted hover:text-paper hover:underline">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="footer-categories"
        onClick={() => setOpen(!open)}
        className="tap label-caps mt-2 cursor-pointer border-b-2 border-accent py-1"
      >
        {open ? labels.showLess : labels.showAll}
      </button>
    </>
  );
}
