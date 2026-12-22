"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { NavCategory, NavGroup } from "@/lib/view";

type Labels = { main: string };
type Promo = { title: string; text: string; cta: string; href: string };

const top = "label-caps flex items-center gap-2 py-2 text-[0.875rem] whitespace-nowrap";

/** A group of one category without models is a plain link; the others open a panel. */
const hasPanel = (group: NavGroup) => group.categories.length > 1 || group.categories[0].brands.length > 0;

export function DesktopNav({ groups, labels, promo }: { groups: NavGroup[]; labels: Labels; promo: Promo }) {
  const [open, setOpen] = useState<string | null>(null);
  // Set while the panel was opened by hovering, so the click that follows keeps it open.
  const hovered = useRef<string | null>(null);
  const close = () => {
    hovered.current = null;
    setOpen(null);
  };

  function column(category: NavCategory) {
    return (
      <li key={category.id}>
        <Link href={category.href} onClick={close} className="label-caps block border-b-2 border-paper pb-3 text-sm hover:underline">
          {category.name}
        </Link>
        {category.brands.map((brand) => (
          <div key={brand.href} className="mt-4">
            <Link href={brand.href} onClick={close} className="text-lg font-bold hover:underline">
              {brand.name}
            </Link>
            <ul className="mt-1 space-y-1">
              {brand.models.map((model) => (
                <li key={model.href}>
                  <Link href={model.href} onClick={close} className="hover:underline">
                    {model.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </li>
    );
  }

  return (
    <nav
      aria-label={labels.main}
      className="hidden min-w-0 flex-1 self-stretch [--track:0.2em] [&:lang(he)]:[--track:0.12em] xl:block"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.currentTarget.querySelector<HTMLButtonElement>(`[aria-controls="menu-${open}"]`)?.focus();
          close();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
      onMouseLeave={close}
    >
      <ul className="flex h-full gap-8">
        {groups.map((group) => (
          <li
            key={group.id}
            className={`flex items-center border-b-2 ${open === group.id ? "border-paper" : "border-transparent"}`}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse" || open === group.id) return;
              if (!hasPanel(group)) return close();
              hovered.current = group.id;
              setOpen(group.id);
            }}
          >
            {hasPanel(group) ? (
              <button
                type="button"
                aria-expanded={open === group.id}
                aria-controls={`menu-${group.id}`}
                className={top}
                onClick={() => {
                  if (hovered.current === group.id && open === group.id) hovered.current = null;
                  else setOpen(open === group.id ? null : group.id);
                }}
              >
                {group.name}
                <span aria-hidden="true" className="size-1.5 -translate-y-0.5 rotate-45 border-b border-r border-current" />
              </button>
            ) : (
              <Link href={group.categories[0].href} onClick={close} className={`${top} hover:underline`}>
                {group.name}
              </Link>
            )}
            {/* Inside the item, so Tab moves from the trigger straight into its panel. */}
            {hasPanel(group) && (
              <div id={`menu-${group.id}`} hidden={open !== group.id} className="light absolute inset-x-0 top-full max-h-[70dvh] overflow-y-auto border-b border-line shadow-xl">
                {open === group.id && (
                  <div className="wrap flex gap-10 py-9">
                    <ul className="grid min-w-0 flex-1 grid-cols-3 content-start gap-10">{group.categories.map(column)}</ul>
                    <div className="w-80 shrink-0 self-start bg-[#111] p-6 text-white">
                      <div className="notch relative aspect-[16/10]">
                        <Image src="/images/banner.jpg" alt="" fill sizes="272px" className="object-cover" />
                      </div>
                      <p className="label-caps mt-4 text-sm">{promo.title}</p>
                      <p className="mt-2 text-white/75">{promo.text}</p>
                      <a href={promo.href} onClick={close} className="label-caps mt-4 inline-block border-b-2 border-white pb-1">
                        {promo.cta}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
