"use client";
import Image from "@/components/VersionedImage";
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveListAction, type Result } from "@/app/(panel)/admin/(shell)/content-actions";
import type { ItemKind, ItemRow } from "@/lib/admin/items";
import { Select } from "./Inputs";
import { SaveBar, useUnsaved } from "./SaveBar";
import { moved, useDrag } from "./useDrag";

export function CatalogList({ kind, items, categories }: { kind: ItemKind; items: ItemRow[]; categories: [string, string][] }) {
  const [list, setList] = useState(items);
  const [saved, setSaved] = useState(items);
  const [category, setCategory] = useState("");
  const [filters, setFilters] = useState(false);
  const [result, setResult] = useState<Result>();
  const [busy, start] = useTransition();
  if (items !== saved) {
    setSaved(items);
    setList(items);
  }
  const state = (rows: ItemRow[]) => JSON.stringify(rows.map((r) => [r.id, r.visible]));
  const dirty = state(list) !== state(saved);
  useUnsaved(dirty);
  const shown = list.filter((r) => !category || r.categoryId === category);
  /** Moves within what is shown; the rest stay where they are. */
  const move = (from: number, to: number) => {
    const next = moved(shown, from, to);
    let i = 0;
    setList(list.map((r) => (!category || r.categoryId === category ? next[i++] : r)));
  };
  const drag = useDrag(move);
  const save = () => start(async () => setResult(await saveListAction(kind, list.map(({ id, visible }) => ({ id, visible })))));

  return (
    <>
      {kind === "models" && (
        <div className="mb-3 max-w-64">
          <button type="button" className="btn mb-2 sm:hidden" aria-expanded={filters} onClick={() => setFilters(!filters)}>סינון{category ? " (1)" : ""}</button>
          <div className={filters ? "" : "hidden sm:block"}>
          <Select label="קטגוריה" value={category} onChange={setCategory} options={[["", "הכול"], ...categories]} />
          </div>
        </div>
      )}
      <ul className="card divide-y divide-line">
        {shown.map((item, i) => (
          <li key={item.id} data-sort={i} data-item={item.id} className="flex flex-wrap items-center gap-2 p-3">
            <button type="button" aria-label="גרירה לשינוי הסדר" className="btn cursor-grab px-3" {...drag(i)}>⠿</button>
            {item.picture ? (
              <Image src={item.picture} alt="" width={128} height={96} unoptimized className="h-12 w-16 rounded-lg border border-line bg-white object-contain" />
            ) : (
              <span className="h-12 w-16 rounded-lg border border-dashed border-line" />
            )}
            <Link href={`/admin/catalog/${kind}/${item.id}`} className="min-w-32 flex-1 font-bold break-words hover:underline">
              {item.name}
              {item.note && <span className="block text-xs font-normal text-muted">{item.note}</span>}
            </Link>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
              <input type="checkbox" className="size-5 accent-ink" checked={item.visible} onChange={(e) => setList(list.map((r) => (r.id === item.id ? { ...r, visible: e.target.checked } : r)))} />
              {item.visible ? "מופיע" : "מוסתר"}
            </label>
            <button type="button" aria-label={`הזזת ${item.name} למעלה`} className="btn px-3" disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
            <button type="button" aria-label={`הזזת ${item.name} למטה`} className="btn px-3" disabled={i === shown.length - 1} onClick={() => move(i, i + 1)}>↓</button>
          </li>
        ))}
      </ul>
      <SaveBar dirty={dirty} busy={busy} result={result} onSave={save} />
    </>
  );
}
