"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { LogoutButton } from "./LogoutButton";
import { PanelLogo } from "./PanelLogo";

// 24×24 line icons.
const icons = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  products: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
  pictures: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01",
  pages: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
  users: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c1.8.9 3 3 3 5.5",
  activity: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z",
  menu: "M4 7h16M4 12h16M4 17h16",
};

/** Without an address: not built yet. */
const nav: { label: string; icon: keyof typeof icons; href?: string }[] = [
  { label: "בית", icon: "home", href: "/admin" },
  { label: "מוצרים", icon: "products" },
  { label: "תמונות", icon: "pictures" },
  { label: "דפים וטקסטים", icon: "pages" },
  { label: "הגדרות", icon: "settings" },
  { label: "משתמשים", icon: "users", href: "/admin/users" },
  { label: "יומן פעילות", icon: "activity", href: "/admin/activity" },
];

const Icon = ({ name }: { name: keyof typeof icons }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={icons[name]} />
  </svg>
);

function Menu({ onPick }: { onPick?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="תפריט ראשי">
      <ul className="grid gap-1 p-3">
        {nav.map(({ label, icon, href }) => (
          <li key={label}>
            {href ? (
              <Link
                href={href}
                onClick={onPick}
                aria-current={path === href ? "page" : undefined}
                className="flex min-h-11 items-center gap-3 rounded-lg border-s-4 border-transparent px-3 text-sm font-bold hover:bg-white/70 aria-[current=page]:border-brand aria-[current=page]:bg-white aria-[current=page]:shadow-sm"
              >
                <Icon name={icon} />
                {label}
              </Link>
            ) : (
              <span aria-disabled="true" className="flex min-h-11 items-center gap-3 rounded-lg border-s-4 border-transparent px-3 text-sm text-muted">
                <Icon name={icon} />
                {label}
                <span className="ms-auto rounded-full bg-black/5 px-2 py-0.5 text-xs">בקרוב</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A dark bar on top and the menu at the side; on a phone the menu opens over the page. */
export function PanelShell({ name, children }: { name: string; children: React.ReactNode }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();
  return (
    <>
      <header className="on-dark sticky top-0 z-10 flex h-16 items-center gap-3 border-b-2 border-brand bg-ink px-3 text-white lg:px-5">
        <button type="button" aria-label="פתיחת התפריט" className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-white/10 lg:hidden" onClick={() => drawer.current?.showModal()}>
          <Icon name="menu" />
        </button>
        <PanelLogo />
        <span className="ms-auto min-w-0 truncate text-sm font-bold">{name}</span>
        <LogoutButton />
      </header>
      <dialog ref={drawer} aria-label="תפריט" onClick={(e) => e.target === drawer.current && close()} className="fixed inset-y-0 start-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-canvas text-ink backdrop:bg-black/60 lg:hidden">
        <div className="flex justify-end p-3 pb-0">
          <button type="button" className="btn" onClick={close}>סגירה</button>
        </div>
        <Menu onPick={close} />
      </dialog>
      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 overflow-y-auto border-e border-line lg:block">
          <Menu />
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 lg:px-8">
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
      </div>
    </>
  );
}
