"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { fill } from "@/lib/i18n";
import type { NavCategory } from "@/lib/view";

type Labels = { main: string; allIn: string; openSubmenu: string };

export function DesktopNav({ tree, labels }: { tree: NavCategory[]; labels: Labels }) {
  const [open, setOpen] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const current = tree.find((c) => c.id === open);

  return (
    <nav
      aria-label={labels.main}
      className="hidden border-t border-line lg:block"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(null);
          trigger.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null);
      }}
      onMouseLeave={() => setOpen(null)}
    >
      <ul className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-3 px-4">
        {tree.map((category) => (
          <li key={category.id} className="flex items-center">
            <Link href={category.href} onClick={() => setOpen(null)} className="py-3 text-sm font-bold hover:underline">
              {category.name}
            </Link>
            {category.brands.length > 0 && (
              <button
                type="button"
                aria-expanded={open === category.id}
                aria-controls="mega-panel"
                aria-label={fill(labels.openSubmenu, { name: category.name })}
                className="px-2 py-3 text-muted"
                onClick={(e) => {
                  trigger.current = e.currentTarget;
                  setOpen(open === category.id ? null : category.id);
                }}
              >
                <span aria-hidden="true">▾</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      <div id="mega-panel" hidden={!current} className="absolute inset-x-0 top-full border-y border-line bg-panel">
        {current && (
          <div className="mx-auto max-w-7xl px-4 py-6">
            <ul className="grid grid-cols-4 gap-6">
              {current.brands.map((brand) => (
                <li key={brand.href}>
                  <Link href={brand.href} onClick={() => setOpen(null)} className="font-extrabold hover:underline">
                    {brand.name}
                  </Link>
                  <ul className="mt-2 space-y-1">
                    {brand.models.map((model) => (
                      <li key={model.href}>
                        <Link href={model.href} onClick={() => setOpen(null)} className="text-muted hover:text-paper hover:underline">
                          {model.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <Link href={current.href} onClick={() => setOpen(null)} className="mt-6 inline-block font-bold underline">
              {fill(labels.allIn, { name: current.name })}
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
