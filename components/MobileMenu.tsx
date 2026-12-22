"use client";

import Link from "next/link";
import { useRef } from "react";
import { fill } from "@/lib/i18n";
import type { NavCategory } from "@/lib/view";
import { LanguageSwitcher } from "./LanguageSwitcher";

type Props = {
  tree: NavCategory[];
  labels: { main: string; menu: string; close: string; allIn: string };
  language: { label: string; lang: string };
};

export function MobileMenu({ tree, labels, language }: Props) {
  // A modal <dialog> gives focus trapping and Escape handling for free.
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <div className="lg:hidden">
      <button type="button" aria-label={labels.menu} className="p-2 text-2xl" onClick={() => dialog.current?.showModal()}>
        <span aria-hidden="true">☰</span>
      </button>
      <dialog
        ref={dialog}
        aria-label={labels.menu}
        className="fixed inset-y-0 start-0 end-auto m-0 h-dvh max-h-none w-[min(20rem,85vw)] overflow-y-auto bg-panel p-4 text-paper"
      >
        <div className="flex items-center justify-between">
          <LanguageSwitcher {...language} />
          <button type="button" aria-label={labels.close} className="p-2 text-2xl" onClick={close}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <nav aria-label={labels.main}>
          <ul className="mt-4 divide-y divide-line">
            {tree.map((category) => (
              <li key={category.id}>
                {category.brands.length === 0 ? (
                  <Link href={category.href} onClick={close} className="block py-3 font-bold">
                    {category.name}
                  </Link>
                ) : (
                  <details>
                    <summary className="cursor-pointer py-3 font-bold">{category.name}</summary>
                    <div className="pb-3 ps-4">
                      <Link href={category.href} onClick={close} className="block py-2 underline">
                        {fill(labels.allIn, { name: category.name })}
                      </Link>
                      {category.brands.map((brand) => (
                        <details key={brand.href}>
                          <summary className="cursor-pointer py-2">{brand.name}</summary>
                          <ul className="ps-4">
                            <li>
                              <Link href={brand.href} onClick={close} className="block py-2 underline">
                                {fill(labels.allIn, { name: brand.name })}
                              </Link>
                            </li>
                            {brand.models.map((model) => (
                              <li key={model.href}>
                                <Link href={model.href} onClick={close} className="block py-2 text-muted">
                                  {model.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </details>
                      ))}
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </div>
  );
}
