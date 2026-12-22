"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
  // The item the mouse has reached through its button. Further movement there does nothing,
  // so a panel closed by a click or Escape stays closed until the mouse leaves.
  const reached = useRef<string | null>(null);
  const nav = useRef<HTMLElement>(null);
  const close = () => {
    hovered.current = null;
    setOpen(null);
  };

  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(null);
  }

  useEffect(() => {
    if (!open) return;
    const dismiss = () => {
      hovered.current = null;
      setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (nav.current?.contains(document.activeElement)) nav.current.querySelector<HTMLButtonElement>(`[aria-controls="menu-${open}"]`)?.focus();
      dismiss();
    };
    const onPointer = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) dismiss();
    };
    // Only the page: scrolling inside the panel does not reach the window.
    window.addEventListener("scroll", dismiss, { passive: true });
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("scroll", dismiss);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  /** Longer lists get more columns, up to three, so a panel stays short enough to read. */
  const columnsOf = (category: NavCategory) =>
    Math.min(3, Math.max(1, Math.ceil(category.brands.reduce((sum, b) => sum + b.models.length + 2, 0) / 18)));

  function column(category: NavCategory) {
    const columns = columnsOf(category);
    return (
      <li key={category.id} className="min-w-0" style={{ flex: `${columns} 1 0` }}>
        <Link href={category.href} onClick={close} className="label-caps block border-b-2 border-paper pb-3 text-sm hover:underline">
          {category.name}
        </Link>
        <div className="gap-6" style={{ columnCount: columns }}>
          {category.brands.map((brand) => (
            <div key={brand.href} className="break-inside-avoid pt-4">
              <Link href={brand.href} onClick={close} className="font-bold hover:underline">
                {brand.name}
              </Link>
              <ul className="mt-1">
                {brand.models.map((model) => (
                  <li key={model.href}>
                    <Link href={model.href} onClick={close} className="block py-0.5 text-sm text-muted hover:text-paper hover:underline">
                      {model.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </li>
    );
  }

  return (
    <nav
      ref={nav}
      aria-label={labels.main}
      className="hidden min-w-0 flex-1 self-stretch [--track:0.2em] [&:lang(he)]:[--track:0.12em] xl:block"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <ul className="flex h-full gap-8">
        {groups.map((group) => (
          <li
            key={group.id}
            className={`flex items-center border-b-2 ${open === group.id ? "border-paper" : "border-transparent"}`}
            // The panel is inside the item, so moving from the button into it is not leaving.
            onPointerLeave={(e) => {
              if (e.pointerType !== "mouse") return;
              reached.current = null;
              close();
            }}
          >
            {hasPanel(group) ? (
              <button
                type="button"
                aria-expanded={open === group.id}
                aria-controls={`menu-${group.id}`}
                className={top}
                // Movement, not enter: a button scrolled under a resting mouse must not open.
                onPointerMove={(e) => {
                  if (e.pointerType !== "mouse" || reached.current === group.id) return;
                  reached.current = group.id;
                  if (open === group.id) return;
                  hovered.current = group.id;
                  setOpen(group.id);
                }}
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
              <div id={`menu-${group.id}`} hidden={open !== group.id} className="light absolute inset-x-0 top-full max-h-[calc(100dvh-13rem)] overflow-y-auto overscroll-contain border-b border-line shadow-xl">
                {open === group.id && (
                  <div className="wrap flex gap-8 py-7">
                    <ul className="flex min-w-0 flex-1 items-start gap-6">{group.categories.map(column)}</ul>
                    <div className="hidden w-72 shrink-0 self-start bg-[#111] p-6 text-white 2xl:block">
                      <p className="label-caps text-sm">{promo.title}</p>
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
