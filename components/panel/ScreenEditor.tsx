"use client";
/** Any screen that is made of fields and lists (lib/admin/screen-types.ts), saved and undone like a product. */
import { useState, useTransition } from "react";
import { saveScreenAction, type Result } from "@/app/(panel)/admin/(shell)/content-actions";
import type { Block, Field, FieldSpec, Item, List, Screen, ScreenId, ScreenInput } from "@/lib/admin/screen-types";
import { Check, Input, Section, Select } from "./Inputs";
import { MediaInput } from "./MediaInput";
import { Pictures } from "./Pictures";
import { RichEditor } from "./RichEditor";
import { SaveBar, useUnsaved } from "./SaveBar";
import { UndoButton } from "./UndoButton";
import { moved } from "./useDrag";

const PAGE = 40;

function Control({ spec, value, onChange, error, current }: { spec: FieldSpec; value: string; onChange: (value: string) => void; error?: string; current?: string }) {
  const { label, type = "text", ltr, hint, options } = spec;
  const wrong = error && <p role="alert" className="text-sm font-bold text-red-800">{error}</p>;
  if (type === "check") return <Check label={label} checked={value === "1"} onChange={(on) => onChange(on ? "1" : "")} />;
  if (type === "select") return <Select label={label} value={value} onChange={onChange} options={options!} error={error} />;
  if (type === "rich") {
    return (
      <div>
        <RichEditor label={label} value={value} onChange={onChange} ltr={ltr} hint={hint} />
        {wrong}
      </div>
    );
  }
  if (type === "picture") {
    return (
      <div className="grid content-start gap-1">
        <span className="text-sm font-bold">{label}</span>
        <Pictures single label="העלאת תמונה" current={current} value={value ? [value] : []} onChange={(list) => onChange(list[0] ?? "")} />
        {hint && <span className="text-sm text-muted">{hint}</span>}
        {wrong}
      </div>
    );
  }
  if (type === "media") return <MediaInput label={label} value={value} current={current} hint={hint} onChange={onChange} />;
  return <Input label={label} value={value} onChange={onChange} error={error} hint={hint} ltr={ltr} long={type === "long"} />;
}

const titleOf = (item: Item) => item.values.title_he || item.values.question_he || item.values.name_he || item.title || "חדש";

function ListEditor({ list, items, onChange, error }: { list: List; items: Item[]; onChange: (items: Item[]) => void; error?: string }) {
  const set = (id: string, next: Partial<Item>) => onChange(items.map((item) => (item.id === id ? { ...item, ...next } : item)));
  const left = list.choices?.filter(([id]) => !items.some((item) => item.id === id));
  const add = (id: string, title = "") => onChange([...items, { id, title, visible: true, values: {} }]);
  return (
    <div className="grid gap-2">
      {error && <p role="alert" className="text-sm font-bold text-red-800">{error}</p>}
      <ul className="grid gap-2">
        {items.map((item, i) => (
          <li key={item.id} data-item={item.id} className="rounded-lg border border-line p-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`min-w-32 flex-1 font-bold break-words ${item.visible ? "" : "text-muted"}`}>{titleOf(item)}</span>
              {list.hideable && <Check label={item.visible ? "מופיע" : "מוסתר"} checked={item.visible} onChange={(visible) => set(item.id, { visible })} />}
              {list.sortable && (
                <>
                  <button type="button" aria-label={`הזזת ${titleOf(item)} למעלה`} className="btn px-3" disabled={i === 0} onClick={() => onChange(moved(items, i, i - 1))}>↑</button>
                  <button type="button" aria-label={`הזזת ${titleOf(item)} למטה`} className="btn px-3" disabled={i === items.length - 1} onClick={() => onChange(moved(items, i, i + 1))}>↓</button>
                </>
              )}
              {list.removable && (
                <button type="button" className="btn px-3 text-red-800" onClick={() => window.confirm(`להסיר את "${titleOf(item)}"?`) && onChange(items.filter((o) => o.id !== item.id))}>הסרה</button>
              )}
            </div>
            {list.fields.length > 0 && (
              <details className="mt-1" open={item.id.startsWith("new-") || undefined}>
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold underline">עריכה</summary>
                <div className="grid gap-3 pb-1 sm:grid-cols-2">
                  {list.fields.map((field) => (
                    <Control key={field.name} spec={field} value={item.values[field.name] ?? ""} onChange={(value) => set(item.id, { values: { ...item.values, [field.name]: value } })} />
                  ))}
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>
      {list.add &&
        (left ? (
          <div className="max-w-sm">
            <Select label={list.add} value="" onChange={(id) => id && add(id, left.find(([value]) => value === id)![1])} options={[["", "בחרו"], ...left]} />
          </div>
        ) : (
          <div>
            <button type="button" className="btn" onClick={() => add(`new-${Date.now()}`)}>{list.add}</button>
          </div>
        ))}
    </div>
  );
}

const valuesOf = (screen: Screen): ScreenInput => ({
  fields: Object.fromEntries(screen.blocks.flatMap((b) => (b.fields ?? []).map((f) => [f.id, f.value]))),
  lists: Object.fromEntries(screen.blocks.flatMap((b) => (b.list ? [[b.list.id, b.list.items]] : []))),
});
const differ = <T,>(a: Record<string, T>, b: Record<string, T>) => Object.fromEntries(Object.entries(a).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(b[key])));

/** With a search, only what matches, a page of it at a time. */
function found(all: Block[], values: Record<string, string>, search: string, limit: number) {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  const blocks: Block[] = [];
  let room = limit;
  for (const block of all) {
    const fields: Field[] = (block.fields ?? []).filter((f) => matches(block.title) || matches(`${block.title} ${f.label} ${values[f.id]} ${f.id}`));
    if (!fields.length) continue;
    if (room <= 0) return { blocks, more: true };
    blocks.push({ ...block, fields: fields.slice(0, room) });
    if (fields.length > room) return { blocks, more: true };
    room -= fields.length;
  }
  return { blocks, more: false };
}

export function ScreenEditor({ id, screen, version, undo }: { id: ScreenId; screen: Screen; version: string; undo?: string }) {
  const [draft, setDraft] = useState(() => valuesOf(screen));
  const [saved, setSaved] = useState(draft);
  const [seen, setSeen] = useState(version);
  const [result, setResult] = useState<Result>();
  const [busy, start] = useTransition();
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  // Saved or undone: show what the database now holds.
  if (seen !== version) {
    setSeen(version);
    setDraft(valuesOf(screen));
    setSaved(valuesOf(screen));
  }
  const changed: ScreenInput = { fields: differ(draft.fields, saved.fields), lists: differ(draft.lists, saved.lists) };
  const dirty = Object.keys(changed.fields).length + Object.keys(changed.lists).length > 0;
  useUnsaved(dirty);
  const errors = result?.fields ?? {};

  const save = () => {
    if (screen.confirm && !window.confirm(screen.confirm)) return;
    start(async () => {
      const done = await saveScreenAction(id, changed);
      setResult(done);
      if (!done.fields) setSaved(draft);
    });
  };

  const { blocks, more } = screen.search ? found(screen.blocks, draft.fields, search, shown) : { blocks: screen.blocks, more: false };

  return (
    <>
      <div className="grid gap-4">
        {screen.search && (
          <div className="card p-3">
            <Input label="חיפוש" type="search" value={search} onChange={(v) => (setSearch(v), setShown(PAGE))} placeholder="כתבו מילה שמופיעה באתר" />
          </div>
        )}
        {blocks.map((block) => (
          <Section key={block.id} id={block.id} title={block.title} about={block.about}>
            {(block.fields?.length ?? 0) > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {block.fields!.map((field) => (
                  <Control key={field.id} spec={field} current={field.current} error={errors[field.id]} value={draft.fields[field.id] ?? ""} onChange={(value) => setDraft((d) => ({ ...d, fields: { ...d.fields, [field.id]: value } }))} />
                ))}
              </div>
            )}
            {block.list && (
              <ListEditor list={block.list} items={draft.lists[block.list.id] ?? []} error={errors[block.list.id]} onChange={(items) => setDraft((d) => ({ ...d, lists: { ...d.lists, [block.list!.id]: items } }))} />
            )}
          </Section>
        ))}
        {screen.search && !blocks.length && <p className="text-muted">לא נמצא.</p>}
        {more && <button type="button" className="btn justify-self-start" onClick={() => setShown(shown + PAGE)}>להציג עוד</button>}
        {undo && (
          <div>
            <UndoButton id={undo} label="ביטול השינוי האחרון" />
          </div>
        )}
      </div>
      <SaveBar dirty={dirty} busy={busy} result={result} onSave={save} />
    </>
  );
}
