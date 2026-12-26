"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteAction, duplicateAction, saveProductAction, type Result } from "@/app/(panel)/admin/(shell)/content-actions";
import type { ProductDraft } from "@/lib/admin/products";
import { Check, Input, Section, Select } from "./Inputs";
import { Pictures } from "./Pictures";
import { SaveBar, useUnsaved } from "./SaveBar";
import { UndoButton } from "./UndoButton";

type Options = [string, string][];
export type ProductChoices = {
  categories: Options; brands: Options; types: Options; styles: Options; colours: Options; materials: Options; finishes: Options;
  models: { id: string; name: string; categoryId: string }[];
  /** How many products each category has. */
  counts: Record<string, number>;
};

export function ProductEditor({ initial, choices, version, undo, first, current }: { current?: string; initial: ProductDraft; choices: ProductChoices; version: string; undo?: string; first?: Result }) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [seen, setSeen] = useState(version);
  const [result, setResult] = useState(first);
  const [busy, start] = useTransition();
  const [modelSearch, setModelSearch] = useState("");
  const router = useRouter();
  // Saved or undone: show what the database now holds.
  if (seen !== version) {
    setSeen(version);
    setDraft(initial);
    setSaved(initial);
  }
  const isNew = !draft.id;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useUnsaved(dirty);

  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const errors = result?.fields ?? {};
  const text = (key: "nameHe" | "nameEn" | "descriptionHe" | "descriptionEn" | "seoTitleHe" | "seoTitleEn" | "seoDescriptionHe" | "seoDescriptionEn" | "price" | "years" | "versions", label: string, more: { long?: boolean; ltr?: boolean; hint?: string; inputMode?: "decimal" } = {}) => (
    <Input label={label} value={draft[key]} onChange={(v) => set(key, v)} error={errors[key]} {...more} />
  );
  const toggle = (key: "modelIds" | "materialIds" | "finishIds", id: string, on: boolean) => set(key, on ? [...draft[key], id] : draft[key].filter((x) => x !== id));
  const variant = (i: number, next: Partial<ProductDraft["variants"][number]>) => set("variants", draft.variants.map((v, at) => (at === i ? { ...v, ...next } : v)));
  const words = modelSearch.trim().toLowerCase();
  const models = choices.models.filter((m) => draft.modelIds.includes(m.id) || (m.categoryId === draft.categoryId && m.name.toLowerCase().includes(words)));
  const places = (choices.counts[draft.categoryId] ?? 0) + (isNew || draft.categoryId !== saved.categoryId ? 1 : 0);

  const save = () =>
    start(async () => {
      const done = await saveProductAction(draft);
      setResult(done);
      if (!done.id) return;
      setSaved(draft);
      if (isNew) router.replace(`/admin/products/${done.id}?saved=1`);
    });
  const act = (run: () => Promise<Result>, after: (done: Result) => void) =>
    start(async () => {
      const done = await run();
      setResult(done);
      if (done.ok) after(done);
    });

  return (
    <>
      <div className="grid gap-4">
        <Section title="שם ותיאור" about="מופיע בדף המוצר וברשימות באתר.">
          <div className="grid gap-3 sm:grid-cols-2">
            {text("nameHe", "שם בעברית")}
            {text("nameEn", "שם באנגלית", { ltr: true, hint: "בלי שם באנגלית הדף באנגלית לא יופיע בגוגל" })}
            {text("descriptionHe", "תיאור בעברית", { long: true })}
            {text("descriptionEn", "תיאור באנגלית", { long: true, ltr: true })}
          </div>
        </Section>

        <Section id="pictures" title="תמונות" about={draft.variants.length ? "תמונות נוספות בדף המוצר. התמונה של כל צבע נמצאת למטה, בצבעים." : "התמונה הראשית מופיעה ברשימות ובראש דף המוצר. אפשר לגרור כדי לשנות סדר."}>
          <Pictures value={draft.pictures} onChange={(v) => set("pictures", v)} main={!draft.variants.length} current={draft.variants.length ? undefined : current} />
          {errors.pictures && <p className="text-sm font-bold text-red-800">{errors.pictures}</p>}
        </Section>

        <Section id="price" title="מחיר" about="בשקלים, כולל מע״מ. בלי מחיר, באתר יופיע כפתור לבקשת הצעה.">
          {draft.choices.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {draft.choices.map((c, i) => (
                <Input key={c.choice} label={c.name} value={c.price} inputMode="decimal" ltr error={errors[`choices.${i}.price`]} onChange={(price) => set("choices", draft.choices.map((x, at) => (at === i ? { ...x, price } : x)))} />
              ))}
            </div>
          ) : draft.variants.length && draft.separatePrices ? (
            <p className="text-sm">המחיר של כל צבע נכתב למטה, בצבעים.</p>
          ) : (
            <div className="max-w-48">{text("price", "מחיר", { ltr: true, inputMode: "decimal", hint: draft.variants.length ? "לכל הצבעים" : undefined })}</div>
          )}
          {draft.variants.length > 0 && !draft.choices.length && (
            <Check
              label="מחיר שונה לכל צבע"
              checked={draft.separatePrices}
              // Each colour starts from the price they shared.
              onChange={(on) => setDraft((d) => ({ ...d, separatePrices: on, price: on ? d.price : (d.variants[0]?.price ?? d.price), variants: on ? d.variants.map((v) => ({ ...v, price: v.price || d.price })) : d.variants }))}
            />
          )}
        </Section>

        <Section title="צבעים" about="רק למוצר שנמכר בכמה צבעים. לקוח בוחר צבע בדף המוצר, והצבע הראשון מוצג ראשון.">
          {errors.variants && <p className="text-sm font-bold text-red-800">{errors.variants}</p>}
          {draft.variants.map((v, i) => (
            <div key={i} className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-3">
              <Select label="צבע" value={v.color} onChange={(color) => variant(i, { color })} options={[["", "בחרו צבע"], ...choices.colours]} error={errors[`variants.${i}.color`]} />
              <Select label="כיסוי" value={v.coverage} onChange={(coverage) => variant(i, { coverage })} options={[["", "—"], ["full", "מלא"], ["partial", "חלקי"]]} />
              {draft.separatePrices && <Input label="מחיר לצבע זה" value={v.price} ltr inputMode="decimal" error={errors[`variants.${i}.price`]} onChange={(price) => variant(i, { price })} />}
              <div className="sm:col-span-3">
                <Pictures single label="תמונה לצבע" current={current} value={v.image ? [v.image] : []} onChange={(list) => variant(i, { image: list[0] ?? "" })} />
              </div>
              <div>
                <button type="button" className="btn text-red-800" onClick={() => set("variants", draft.variants.filter((_, at) => at !== i))}>הסרת הצבע</button>
              </div>
            </div>
          ))}
          <div>
            <button type="button" className="btn" onClick={() => set("variants", [...draft.variants, { color: "", coverage: "", image: "", price: "" }])}>הוספת צבע</button>
          </div>
        </Section>

        <Section title="לאילו כלים" about="קובע באילו דפי קטגוריה, יצרן ודגם המוצר מופיע.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="קטגוריה" value={draft.categoryId} onChange={(v) => setDraft((d) => ({ ...d, categoryId: v, position: (choices.counts[v] ?? 0) + 1 }))} options={[["", "בחרו קטגוריה"], ...choices.categories]} error={errors.categoryId} />
            <Select label="סוג" value={draft.type} onChange={(v) => set("type", v)} options={choices.types} />
            <Select label="מוצר לכל הדגמים של יצרן" value={draft.brandId} onChange={(v) => set("brandId", v)} options={[["", "לא"], ...choices.brands]} error={errors.brandId} />
            <Check label="מתאים לכל הכלים בקטגוריה" checked={draft.general} onChange={(v) => set("general", v)} />
          </div>
          <fieldset className="grid gap-2">
              <legend className="text-sm font-bold">דגמים</legend>
              {(draft.general || Boolean(draft.brandId)) && <p className="text-sm text-muted">אפשר להשאיר בלי דגמים. דגם שמסומן יציג את המוצר גם בדף שלו.</p>}
              <input type="search" className="field" aria-label="חיפוש דגם" placeholder="חיפוש דגם" value={modelSearch} onChange={(e) => setModelSearch(e.target.value)} />
              <div className="grid max-h-56 overflow-y-auto rounded-lg border border-line px-3 sm:grid-cols-2">
                {models.map((m) => (
                  <Check key={m.id} label={m.name} checked={draft.modelIds.includes(m.id)} onChange={(on) => toggle("modelIds", m.id, on)} />
                ))}
                {!models.length && <p className="py-3 text-sm text-muted">אין דגמים. בחרו קטגוריה, או הוסיפו דגם במסך הדגמים.</p>}
              </div>
              {errors.modelIds && <p className="text-sm font-bold text-red-800">{errors.modelIds}</p>}
            </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            {text("years", "שנות ייצור", { ltr: true, hint: "למשל 2015-2019, 2022. ריק: לפי הדגם" })}
            {text("versions", "גרסאות מתאימות", { hint: "מופרדות בפסיקים. אפשר להשאיר ריק" })}
          </div>
          <Check label="לבקש מהלקוח לציין את הגרסה שלו" checked={draft.confirmVersion} onChange={(v) => set("confirmVersion", v)} />
        </Section>

        <Section title="אפשרויות" about="מה הלקוח יכול לבחור בדף המוצר, ואיזה סגנון משמש בסינון.">
          <div className="max-w-64">
            <Select label="סגנון" value={draft.style} onChange={(v) => set("style", v)} options={[["", "בלי"], ...choices.styles]} />
          </div>
          {([["materialIds", "חומרים", choices.materials], ["finishIds", "גימורים", choices.finishes]] as const).map(([key, label, options]) => (
            <fieldset key={key} className="flex flex-wrap gap-x-4">
              <legend className="text-sm font-bold">{label}</legend>
              {options.map(([id, name]) => (
                <Check key={id} label={name} checked={draft[key].includes(id)} onChange={(on) => toggle(key, id, on)} />
              ))}
            </fieldset>
          ))}
        </Section>

        <Section title="הצגה באתר" about="מוצר מוסתר לא מופיע בשום מקום באתר.">
          <Check label="המוצר מופיע באתר" checked={draft.visible} onChange={(v) => set("visible", v)} />
          <div className="max-w-48">
            <Input label="מקום ברשימה של הקטגוריה" type="number" min={1} max={places} value={String(Math.min(draft.position, places || 1))} onChange={(v) => set("position", Math.max(1, Math.round(Number(v)) || 1))} hint={`1 הוא ראשון, מתוך ${places}`} />
          </div>
        </Section>

        <Section title="איך זה נראה בגוגל" about="הכותרת והשורה שמתחתיה בתוצאות החיפוש. אם משאירים ריק, נלקחים מהשם ומהתיאור.">
          <div className="grid gap-3 sm:grid-cols-2">
            {text("seoTitleHe", "כותרת בעברית")}
            {text("seoTitleEn", "כותרת באנגלית", { ltr: true })}
            {text("seoDescriptionHe", "תיאור בעברית", { long: true })}
            {text("seoDescriptionEn", "תיאור באנגלית", { long: true, ltr: true })}
          </div>
        </Section>

        {!isNew && (
          <div className="flex flex-wrap items-center gap-2">
            {undo && <UndoButton id={undo} label="ביטול השינוי האחרון" />}
            <button type="button" className="btn" disabled={busy || dirty} onClick={() => act(() => duplicateAction(draft.id!), (done) => router.push(`/admin/products/${done.id}`))}>שכפול המוצר</button>
            <button type="button" className="btn text-red-800" disabled={busy} onClick={() => window.confirm(`למחוק את "${saved.nameHe}"? המוצר יוסר מהאתר.`) && act(() => deleteAction(draft.id!), () => (setDraft(saved), router.push("/admin/products?deleted=1")))}>מחיקת המוצר</button>
            {dirty && <span className="text-sm text-muted">שמרו לפני שכפול</span>}
          </div>
        )}
      </div>
      <SaveBar dirty={dirty || isNew} busy={busy} result={result} onSave={save} />
    </>
  );
}
