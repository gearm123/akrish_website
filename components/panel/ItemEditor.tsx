"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveItemAction, type Result } from "@/app/(panel)/admin/(shell)/content-actions";
import type { ItemDraft, ItemKind } from "@/lib/admin/items";
import { Check, Input, Section, Select } from "./Inputs";
import { Pictures } from "./Pictures";
import { SaveBar, useUnsaved } from "./SaveBar";
import { UndoButton } from "./UndoButton";

type Options = [string, string][];

export function ItemEditor({ current, kind, initial, categories, brands, groups, version, undo, first }: { current?: string; kind: ItemKind; initial: ItemDraft; categories: Options; brands: Options; groups: Options; version: string; undo?: string; first?: Result }) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [seen, setSeen] = useState(version);
  const [result, setResult] = useState(first);
  const [busy, start] = useTransition();
  const router = useRouter();
  if (seen !== version) {
    setSeen(version);
    setDraft(initial);
    setSaved(initial);
  }
  const isNew = !draft.id;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useUnsaved(dirty);
  const set = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const errors = result?.fields ?? {};
  const text = (key: Exclude<keyof ItemDraft, "visible">, label: string, more: { long?: boolean; ltr?: boolean; hint?: string } = {}) => (
    <Input label={label} value={draft[key] ?? ""} onChange={(v) => set(key, v)} error={errors[key]} {...more} />
  );
  const save = () =>
    start(async () => {
      const done = await saveItemAction(kind, draft);
      setResult(done);
      if (!done.id) return;
      setSaved(draft);
      if (isNew) router.replace(`/admin/catalog/${kind}/${done.id}?saved=1`);
    });

  return (
    <>
      <div className="grid gap-4">
        <Section title="שם ותיאור">
          <div className="grid gap-3 sm:grid-cols-2">
            {text("nameHe", "שם בעברית")}
            {text("nameEn", "שם באנגלית", { ltr: true, hint: isNew ? "ממנו נבנית כתובת הדף" : undefined })}
            {text("descriptionHe", "תיאור בעברית", { long: true })}
            {text("descriptionEn", "תיאור באנגלית", { long: true, ltr: true })}
            {kind === "brands" && text("alias", "איך עוד כותבים את השם", { hint: "כתיב בעברית שאנשים מחפשים" })}
          </div>
        </Section>
        {kind === "models" && (
          <Section title="שיוך ושנים">
            <div className="grid gap-3 sm:grid-cols-3">
              {isNew || !saved.brandId ? (
                <Select label="יצרן" value={draft.brandId} onChange={(v) => set("brandId", v)} options={[["", "בחרו יצרן"], ...brands]} error={errors.brandId} />
              ) : (
                <p className="text-sm"><b className="block">יצרן</b>{brands.find(([id]) => id === draft.brandId)?.[1]}</p>
              )}
              {isNew ? (
                <Select label="קטגוריה" value={draft.categoryId} onChange={(v) => set("categoryId", v)} options={[["", "בחרו קטגוריה"], ...categories]} error={errors.categoryId} />
              ) : (
                <p className="text-sm"><b className="block">קטגוריה</b>{categories.find(([id]) => id === draft.categoryId)?.[1]}</p>
              )}
              {text("years", "שנות ייצור", { ltr: true, hint: "למשל 2015-2019, 2023-" })}
            </div>
          </Section>
        )}
        {kind === "categories" && (
          <Section title="הדף באתר" about="הכותרת בראש דף הקטגוריה, ובאיזו קבוצה בתפריט היא מופיעה.">
            <div className="grid gap-3 sm:grid-cols-2">
              {text("headingHe", "כותרת הדף בעברית")}
              {text("headingEn", "כותרת הדף באנגלית", { ltr: true })}
              <Select label="קבוצה בתפריט" value={draft.menuGroup} onChange={(v) => set("menuGroup", v)} options={[["", "לא בתפריט"], ...groups]} />
            </div>
          </Section>
        )}
        <Section title="תמונה" about={kind === "categories" ? "מופיעה בדף הבית ובראש דף הקטגוריה." : kind === "brands" ? "מופיעה בריבוע של היצרן בדפי הקטגוריה." : "מופיעה בריבוע של הדגם ובראש דף הדגם."}>
          <Pictures single label="העלאת תמונה" current={current} value={draft.picture ? [draft.picture] : []} onChange={(list) => set("picture", list[0] ?? "")} />
        </Section>
        {kind === "categories" && (
          <Section title="איך זה נראה בגוגל" about="אם משאירים ריק, נלקחים מהשם ומהתיאור.">
            <div className="grid gap-3 sm:grid-cols-2">
              {text("seoTitleHe", "כותרת בעברית")}
              {text("seoTitleEn", "כותרת באנגלית", { ltr: true })}
              {text("seoDescriptionHe", "תיאור בעברית", { long: true })}
              {text("seoDescriptionEn", "תיאור באנגלית", { long: true, ltr: true })}
            </div>
          </Section>
        )}
        <Section title="הצגה באתר" about="מה שמוסתר לא מופיע באתר, וגם המוצרים שרק לו.">
          <Check label="מופיע באתר" checked={draft.visible} onChange={(v) => set("visible", v)} />
        </Section>
        {!isNew && undo && (
          <div>
            <UndoButton id={undo} label="ביטול השינוי האחרון" />
          </div>
        )}
      </div>
      <SaveBar dirty={dirty || isNew} busy={busy} result={result} onSave={save} />
    </>
  );
}
