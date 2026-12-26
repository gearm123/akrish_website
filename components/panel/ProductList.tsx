"use client";
import Image from "@/components/VersionedImage";
import Link from "next/link";
import { useState, useTransition } from "react";
import { quickSaveAction, type Result } from "@/app/(panel)/admin/(shell)/content-actions";
import type { ProductRow } from "@/lib/admin/products";
import { Select } from "./Inputs";
import { SaveBar, useUnsaved } from "./SaveBar";

type Change = { price?: string; visible?: boolean };
type Options = [string, string][];
const shows: Options = [["", "כל המוצרים"], ["visible", "מופיעים באתר"], ["hidden", "מוסתרים"], ["nopicture", "בלי תמונה משלהם"], ["noprice", "בלי מחיר"]];
const PAGE = 30;

export function ProductList({ products, categories, brands, types, show: firstShow, anchor }: { products: ProductRow[]; categories: Options; brands: Options; types: Options; show: string; anchor: string }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [type, setType] = useState("all");
  const [show, setShow] = useState(firstShow);
  const [shown, setShown] = useState(PAGE);
  const [changes, setChanges] = useState<Record<string, Change>>({});
  // On a phone only the search is open; a task that came with a filter shows it.
  const [filters, setFilters] = useState(Boolean(firstShow));
  const [result, setResult] = useState<Result>();
  const [busy, start] = useTransition();
  const dirty = Object.keys(changes).length > 0;
  useUnsaved(dirty);

  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = products.filter((p) => {
    const all = `${p.name} ${p.code} ${p.models}`.toLowerCase();
    return (
      words.every((w) => all.includes(w)) &&
      (!category || p.categoryId === category) &&
      (!brand || p.brandIds.includes(brand)) &&
      (type === "all" || p.type === type) &&
      (!show || (show === "visible" ? p.visible : show === "hidden" ? !p.visible : show === "nopicture" ? p.noPicture : p.price === null))
    );
  });

  const chosen = [category, brand, type !== "all", show].filter(Boolean).length;

  /** A value put back as it was is no change. */
  function set(p: ProductRow, next: Change) {
    const change = { ...changes[p.id], ...next };
    if (change.price === String(p.price ?? "")) delete change.price;
    if (change.visible === p.visible) delete change.visible;
    const others = Object.fromEntries(Object.entries(changes).filter(([id]) => id !== p.id));
    setChanges(Object.keys(change).length ? { ...others, [p.id]: change } : others);
  }

  const save = () =>
    start(async () => {
      const done = await quickSaveAction(Object.entries(changes).map(([id, change]) => ({ id, ...change })));
      setResult(done);
      if (done.ok || !done.fields) setChanges({});
    });

  return (
    <>
      <div className="card mb-3 grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="grid gap-1 text-sm font-bold sm:col-span-2 lg:col-span-1">
          חיפוש
          <input type="search" className="field font-normal" value={search} placeholder="שם, דגם או קוד" onChange={(e) => (setSearch(e.target.value), setShown(PAGE))} />
        </label>
        <button type="button" className="btn sm:hidden" aria-expanded={filters} aria-controls="filters" onClick={() => setFilters(!filters)}>
          סינון{chosen ? ` (${chosen})` : ""}
        </button>
        <div id="filters" className={`${filters ? "grid gap-2" : "hidden"} sm:contents`}>
        <Select label="קטגוריה" value={category} onChange={setCategory} options={[["", "הכול"], ...categories]} />
        <Select label="יצרן" value={brand} onChange={setBrand} options={[["", "הכול"], ...brands]} />
        <Select label="סוג" value={type} onChange={setType} options={[["all", "הכול"], ...types]} />
        <Select label="להציג" value={show} onChange={setShow} options={shows} />
        </div>
      </div>
      <p className="mb-2 text-sm text-muted">{found.length === 1 ? "מוצר אחד" : `${found.length} מוצרים`}</p>
      <ul className="card divide-y divide-line">
        {found.slice(0, shown).map((p) => {
          const href = `/admin/products/${p.id}${anchor}`;
          const visible = changes[p.id]?.visible ?? p.visible;
          return (
            <li key={p.id} data-product={p.id} className="grid grid-cols-[5rem_1fr] items-center gap-3 p-3 sm:grid-cols-[5rem_1fr_9rem_8rem]">
              <Link href={href} tabIndex={-1} aria-hidden="true">
                {p.picture ? (
                  <Image src={p.picture} alt="" width={160} height={120} unoptimized className="aspect-[4/3] w-full rounded-lg border border-line bg-white object-contain" />
                ) : (
                  <span className="grid aspect-[4/3] place-items-center rounded-lg border border-dashed border-line text-xs text-muted">אין תמונה</span>
                )}
              </Link>
              <div className="min-w-0">
                <Link href={href} className="font-bold break-words underline-offset-2 hover:underline">{p.name}</Link>
                <p className="text-xs break-words text-muted">{p.models}</p>
              </div>
              <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                {p.range ? (
                  <Link href={href} className="text-sm font-bold underline">
                    <bdi dir="ltr">{p.range[0] === p.range[1] ? "כמה מחירים" : `${p.range.map((n) => n.toLocaleString("en-US")).join("-")} ₪`}</bdi>
                  </Link>
                ) : (
                  <label className="flex items-center gap-1 text-sm">
                    ₪
                    <input inputMode="decimal" dir="ltr" aria-label={`מחיר של ${p.name}`} placeholder="אין מחיר" className="field w-28" value={changes[p.id]?.price ?? String(p.price ?? "")} onChange={(e) => set(p, { price: e.target.value })} />
                  </label>
                )}
              </div>
              <label className="col-span-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold sm:col-span-1">
                <input type="checkbox" className="size-5 accent-ink" checked={visible} onChange={(e) => set(p, { visible: e.target.checked })} />
                {visible ? "מופיע באתר" : "מוסתר"}
              </label>
              {result?.fields?.[p.id] && <p role="alert" className="col-span-full text-sm font-bold text-red-800">{result.fields[p.id]}</p>}
            </li>
          );
        })}
        {!found.length && <li className="p-4 text-sm text-muted">לא נמצאו מוצרים.</li>}
      </ul>
      {found.length > shown && <button type="button" className="btn mt-3" onClick={() => setShown(shown + PAGE)}>להציג עוד</button>}
      <SaveBar dirty={dirty} busy={busy} result={result} onSave={save} />
    </>
  );
}
