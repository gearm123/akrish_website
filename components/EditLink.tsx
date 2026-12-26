"use client";
import { useSyncExternalStore } from "react";

const never = () => () => {};
/** Set at an admin's log-in (app/api/auth). It only shows the button; the admin pages check the session. */
const isEditor = () => /(^|; )akrish_edit=1(;|$)/.test(document.cookie);

/** A small "edit" button for a logged-in admin. The page as built, and as a visitor gets it, has nothing. */
export function EditLink({ product, category, className = "" }: { product?: string; category?: string; className?: string }) {
  const editor = useSyncExternalStore(never, isEditor, () => false);
  if (!editor) return null;
  const what = product ? `product=${encodeURIComponent(product)}` : `category=${encodeURIComponent(category!)}`;
  return (
    // A plain link: the admin is a document of its own.
    <a href={`/admin/go?${what}`} rel="nofollow" className={`z-20 inline-flex min-h-9 items-center rounded-full border border-black/20 bg-white px-3 text-xs font-bold text-black shadow ${className}`}>
      עריכה
    </a>
  );
}
