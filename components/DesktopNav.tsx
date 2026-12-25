"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { NavCategory, NavGroup } from "@/lib/view";

type Labels = { main: string };
type Promo = { title: string; text: string; cta: string; href: string };
type Support = { name: string; links: { name: string; href: string }[] };

const top = "label-caps flex items-center gap-2 py-2 text-[0.875rem] whitespace-nowrap";

/** A group of one category without models is a plain link; the others open a panel. */
const hasPanel = (group: NavGroup) => group.categories.length > 1 || group.categories[0].brands.length > 0;

export function DesktopNav({ groups, labels, promo, support }: { groups: NavGroup[]; labels: Labels; promo: Promo; support: Support }) {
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

  /** An item of the bar: a link when it has an address, else a button with its panel. */
  function item(id: string, name: string, href: string | undefined, panel: ReactNode) {
    return (
      <li
        key={id}
        className={`flex items-center border-b-2 ${open === id ? "border-paper" : "border-transparent"}`}
        // The panel is inside the item, so moving from the button into it is not leaving.
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          reached.current = null;
          close();
        }}
      >
        {!href ? (
          <button
            type="button"
            aria-expanded={open === id}
            aria-controls={`menu-${id}`}
            className={top}
            // Movement, not enter: a button scrolled under a resting mouse must not open.
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse" || reached.current === id) return;
              reached.current = id;
              if (open === id) return;
              hovered.current = id;
              setOpen(id);
            }}
            onClick={() => {
              if (hovered.current === id && open === id) hovered.current = null;
              else setOpen(open === id ? null : id);
            }}
          >
            {name}
            <span aria-hidden="true" className="size-1.5 -translate-y-0.5 rotate-45 border-b border-r border-current" />
          </button>
        ) : (
          <Link href={href} onClick={close} className={`${top} hover:underline`}>
            {name}
          </Link>
        )}
        {/* Inside the item, so Tab moves from the trigger straight into its panel. */}
        {!href && (
          <div id={`menu-${id}`} hidden={open !== id} className="light absolute inset-x-0 top-full max-h-[calc(100dvh-13rem)] overflow-y-auto overscroll-contain border-b border-line shadow-xl">
            {open === id && panel}
          </div>
        )}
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
      <ul className="flex h-full gap-5 2xl:gap-8">
        {groups.map((group) =>
          item(
            group.id,
            group.name,
            hasPanel(group) ? undefined : group.categories[0].href,
            <div className="wrap flex gap-8 py-7">
              <ul className="flex min-w-0 flex-1 items-start gap-6">{group.categories.map(column)}</ul>
              <div className="hidden w-72 shrink-0 self-start bg-[#111] p-6 text-white 2xl:block">
                <p className="label-caps text-sm">{promo.title}</p>
                <p className="mt-2 text-white/75">{promo.text}</p>
                <a href={promo.href} onClick={close} className="label-caps mt-4 inline-block border-b-2 border-white pb-1">
                  {promo.cta}
                </a>
              </div>
            </div>,
          ),
        )}
        {item(
          "support",
          support.name,
          undefined,
          <ul className="wrap flex flex-wrap gap-x-10 gap-y-2 py-7">
            {support.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className="block py-1 font-bold hover:underline">
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>,
        )}
      </ul>
    </nav>
  );
}
