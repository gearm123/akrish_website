"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { fill } from "@/lib/i18n";
import type { NavCategory } from "@/lib/view";

type Labels = { main: string; allIn: string; openSubmenu: string };
type Promo = { title: string; text: string; cta: string; href: string };

export function DesktopNav({ tree, labels, promo }: { tree: NavCategory[]; labels: Labels; promo: Promo }) {
  const [open, setOpen] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const current = tree.find((c) => c.id === open);

  return (
    <nav
      aria-label={labels.main}
      className="hidden min-w-0 flex-1 self-stretch xl:block"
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
      <ul className="flex h-full">
        {tree.map((category) => (
          <li
            key={category.id}
            className={`flex items-center border-b-2 ${open === category.id ? "border-paper" : "border-transparent"}`}
          >
            <Link href={category.href} onClick={() => setOpen(null)} className="label-caps whitespace-nowrap py-2 ps-2 text-[0.6875rem] tracking-normal hover:underline min-[90rem]:ps-2.5 min-[90rem]:text-xs min-[90rem]:tracking-[0.06em]">
              {category.name}
            </Link>
            {category.brands.length > 0 && (
              <button
                type="button"
                aria-expanded={open === category.id}
                aria-controls="mega-panel"
                aria-label={fill(labels.openSubmenu, { name: category.name })}
                className="px-1.5 py-2"
                onClick={(e) => {
                  trigger.current = e.currentTarget;
                  setOpen(open === category.id ? null : category.id);
                }}
              >
                <span aria-hidden="true" className="block size-1.5 -translate-y-0.5 rotate-45 border-b border-r border-current" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <div id="mega-panel" hidden={!current} className="light absolute inset-x-0 top-full max-h-[70dvh] overflow-y-auto border-b border-line shadow-xl">
        {current && (
          <div className="wrap flex gap-10 py-9">
            <div className="min-w-0 flex-1">
              <ul className="grid grid-cols-4 gap-10">
                {current.brands.map((brand) => (
                  <li key={brand.href}>
                    <Link href={brand.href} onClick={() => setOpen(null)} className="label-caps block border-b-2 border-paper pb-3 text-sm hover:underline">
                      {brand.name}
                    </Link>
                    <ul className="mt-4 space-y-2.5 text-lg">
                      {brand.models.map((model) => (
                        <li key={model.href}>
                          <Link href={model.href} onClick={() => setOpen(null)} className="hover:underline">
                            {model.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
              <Link href={current.href} onClick={() => setOpen(null)} className="label-caps mt-8 inline-block border-b-2 border-paper pb-1">
                {fill(labels.allIn, { name: current.name })}
              </Link>
            </div>
            <div className="w-80 shrink-0 self-start bg-[#111] p-6 text-white">
              <div className="notch relative aspect-[16/10]">
                <Image src="/images/banner.jpg" alt="" fill sizes="272px" className="object-cover" />
              </div>
              <p className="label-caps mt-4 text-sm">{promo.title}</p>
              <p className="mt-2 text-white/75">{promo.text}</p>
              <a href={promo.href} onClick={() => setOpen(null)} className="label-caps mt-4 inline-block border-b-2 border-white pb-1">
                {promo.cta}
              </a>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
