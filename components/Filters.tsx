"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";

export type Option = { value: string; label: string };
type Values = { brand: string; model: string; year: string; color: string; style: string; sort: string };
type Props = {
  /** Localized path of the listing, without a query. */
  action: string;
  values: Values;
  brands?: Option[];
  models?: (Option & { brand: string })[];
  years: number[];
  colors: Option[];
  styles: Option[];
  labels: Record<"title" | "brand" | "model" | "year" | "color" | "style" | "any" | "sort" | "newest" | "priceAsc" | "priceDesc" | "apply", string>;
  close: string;
  /** Shown between the two, e.g. how many are listed. */
  children?: ReactNode;
};

const field = "block h-12 w-full rounded-[3px] border border-field bg-ink px-3 text-base";

/**
 * A "filter" button at one end and the sort order at the other. Both are plain GET
 * forms, and the panel is a popover, so it also opens before JavaScript loads.
 */
export function Filters({ action, values, brands, models, years, colors, styles, labels, close, children }: Props) {
  const router = useRouter();
  const panel = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [brand, setBrand] = useState(values.brand);
  const active = [values.brand, values.model, values.year, values.color, values.style].filter(Boolean).length;

  function go(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (value && value !== "newest") params.set(key, String(value));
    }
    dialog.current?.hidePopover();
    router.push(params.size ? `${action}?${params}` : action, { scroll: false });
  }

  function select(name: keyof Values, label: string, options: Option[], onChange?: (value: string) => void) {
    return (
      <label className="block">
        <span className="label-caps mb-2 block">{label}</span>
        <select name={name} defaultValue={values[name]} className={field} onChange={(e) => onChange?.(e.target.value)}>
          <option value="">{labels.any}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    );
  }

  return (
    // Equal side columns keep the middle one in the centre of the page.
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
      <button type="button" popoverTarget={panel} className="btn h-12 cursor-pointer justify-self-start">
        {labels.title}
        {active > 0 && ` (${active})`}
      </button>
      <dialog
        ref={dialog}
        id={panel}
        popover="auto"
        aria-label={labels.title}
        className="fixed inset-y-0 start-0 end-auto m-0 h-dvh max-h-none w-[min(22rem,88vw)] overflow-y-auto border-0 bg-ink px-5 py-3 text-paper shadow-2xl backdrop:bg-black/60"
      >
        <div className="flex items-center justify-between border-b border-line pb-3">
          <p className="label-caps">{labels.title}</p>
          <button type="button" popoverTarget={panel} popoverTargetAction="hide" aria-label={close} className="cursor-pointer p-2 text-xl">
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <form action={action} onSubmit={go} className="flex flex-col gap-4 py-4">
          {values.sort !== "newest" && <input type="hidden" name="sort" value={values.sort} />}
          {brands && select("brand", labels.brand, brands, setBrand)}
          {/* Remounts with the brand, so a model of another brand cannot stay selected. */}
          {models && <div key={brand}>{select("model", labels.model, models.filter((m) => !brand || m.brand === brand))}</div>}
          {years.length > 0 && select("year", labels.year, years.map((y) => ({ value: String(y), label: String(y) })))}
          {colors.length > 0 && select("color", labels.color, colors)}
          {styles.length > 0 && select("style", labels.style, styles)}
          <button type="submit" className="btn h-12 cursor-pointer">{labels.apply}</button>
        </form>
      </dialog>
      <div className="min-w-0 text-center text-muted">{children}</div>
      <form action={action} onSubmit={go} className="flex items-center gap-2 justify-self-end">
        {(["brand", "model", "year", "color", "style"] as const).map(
          (name) => values[name] && <input key={name} type="hidden" name={name} value={values[name]} />,
        )}
        <label className="flex items-center gap-2">
          <span className="label-caps max-sm:sr-only">{labels.sort}</span>
          <select name="sort" defaultValue={values.sort} className={field} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
            <option value="newest">{labels.newest}</option>
            <option value="price-asc">{labels.priceAsc}</option>
            <option value="price-desc">{labels.priceDesc}</option>
          </select>
        </label>
        <noscript>
          <button type="submit" className="btn h-12">{labels.apply}</button>
        </noscript>
      </form>
    </div>
  );
}
