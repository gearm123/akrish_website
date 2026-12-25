"use client";

import Link from "next/link";
import { useRef } from "react";
import { fill } from "@/lib/i18n";
import type { NavCategory, NavGroup } from "@/lib/view";
import { SocialLinks } from "./SocialLinks";
import type { SocialItem } from "@/lib/media";

type Props = {
  social: SocialItem[];
  socialLabels: { social: string; newTab: string; placeholder: string };
  groups: NavGroup[];
  support: { name: string; links: { name: string; href: string }[] };
  labels: { main: string; menu: string; close: string; allIn: string };
};

const row = "flex min-h-14 items-center justify-between gap-3";

function Chevron() {
  return (
    <span aria-hidden="true" className="grid h-8 w-10 shrink-0 place-items-center border-s border-line">
      <span className="size-2 -translate-y-0.5 rotate-45 border-b border-r border-current group-open:translate-y-0.5 group-open:rotate-[225deg]" />
    </span>
  );
}

export function MobileMenu({ social, socialLabels, groups, support, labels }: Props) {
  // A modal <dialog> gives focus trapping and Escape handling for free.
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  function models(category: NavCategory) {
    return (
      <>
        <Link href={category.href} onClick={close} className="block py-2.5 underline">
          {fill(labels.allIn, { name: category.name })}
        </Link>
        {category.brands.map((brand) =>
          brand.models.length === 0 ? (
            <Link key={brand.href} href={brand.href} onClick={close} className="block py-2.5 font-bold">
              {brand.name}
            </Link>
          ) : (
          <details key={brand.href} className="group/brand">
            <summary className="flex cursor-pointer items-center justify-between py-2.5 font-bold">
              {brand.name}
              <span aria-hidden="true" className="me-4 size-2 rotate-45 border-b border-r border-current group-open/brand:rotate-[225deg]" />
            </summary>
            <ul className="ps-4">
              <li>
                <Link href={brand.href} onClick={close} className="block py-2.5 underline">
                  {fill(labels.allIn, { name: brand.name })}
                </Link>
              </li>
              {brand.models.map((model) => (
                <li key={model.href}>
                  <Link href={model.href} onClick={close} className="block py-2.5 text-muted">
                    {model.name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
          ),
        )}
      </>
    );
  }

  return (
    <div className="xl:hidden">
      <button type="button" aria-label={labels.menu} className="p-2" onClick={() => dialog.current?.showModal()}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        aria-label={labels.menu}
        className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-[min(22rem,88vw)] overflow-y-auto bg-panel px-5 py-3 text-paper"
      >
        <div className="flex justify-end border-b border-line pb-3">
          <button type="button" aria-label={labels.close} className="p-2 text-xl" onClick={close}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <nav aria-label={labels.main}>
          <ul className="divide-y divide-line border-b border-line">
            {groups.map((group) => (
              <li key={group.id}>
                {group.categories.length === 1 && group.categories[0].brands.length === 0 ? (
                  <Link href={group.categories[0].href} onClick={close} className={`${row} label-caps text-base font-medium`}>
                    {group.name}
                  </Link>
                ) : (
                  <details className="group">
                    <summary className={`${row} label-caps cursor-pointer text-base font-medium`}>
                      {group.name}
                      <Chevron />
                    </summary>
                    <ul className="pb-3 ps-4">
                      {group.categories.map((category) => (
                        <li key={category.id}>
                          {category.brands.length === 0 ? (
                            <Link href={category.href} onClick={close} className="block py-2.5 font-bold">
                              {category.name}
                            </Link>
                          ) : (
                            <details className="group/category">
                              <summary className="flex cursor-pointer items-center justify-between py-2.5 font-bold">
                                {category.name}
                                <span aria-hidden="true" className="me-4 size-2 rotate-45 border-b border-r border-current group-open/category:rotate-[225deg]" />
                              </summary>
                              <div className="ps-4">{models(category)}</div>
                            </details>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            ))}
            <li>
              <details className="group">
                <summary className={`${row} label-caps cursor-pointer text-base font-medium`}>
                  {support.name}
                  <Chevron />
                </summary>
                <ul className="pb-3 ps-4">
                  {support.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} onClick={close} className="block py-2.5 font-bold">
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          </ul>
        </nav>
        <div className="py-4">
          <SocialLinks items={social} labels={socialLabels} />
        </div>
      </dialog>
    </div>
  );
}
