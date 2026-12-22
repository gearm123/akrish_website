"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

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
};

const field = "mt-2 block h-12 w-full rounded-[3px] border border-field bg-ink px-3 text-base";

/** A plain GET form, so it also works before JavaScript loads. */
function FilterForm({ action, values, brands, models, years, colors, styles, labels, className, onApply }: Props & { className: string; onApply?: () => void }) {
  const router = useRouter();
  const [brand, setBrand] = useState(values.brand);

  function select(name: keyof Values, label: string, options: Option[], onChange?: (value: string) => void) {
    return (
      <label className="min-w-0 flex-1">
        <span className="label-caps">{label}</span>
        <select name={name} defaultValue={values[name]} className={field} onChange={(e) => onChange?.(e.target.value)}>
          {name !== "sort" && <option value="">{labels.any}</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    );
  }

  return (
    <form
      action={action}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        for (const [key, value] of new FormData(e.currentTarget)) {
          if (value && value !== "newest") params.set(key, String(value));
        }
        onApply?.();
        router.push(params.size ? `${action}?${params}` : action);
      }}
    >
      {brands && select("brand", labels.brand, brands, setBrand)}
      {/* Remounts with the brand, so a model of another brand cannot stay selected. */}
      {models && <div key={brand} className="flex min-w-0 flex-1">{select("model", labels.model, models.filter((m) => !brand || m.brand === brand))}</div>}
      {years.length > 0 && select("year", labels.year, years.map((y) => ({ value: String(y), label: String(y) })))}
      {colors.length > 0 && select("color", labels.color, colors)}
      {styles.length > 0 && select("style", labels.style, styles)}
      {select("sort", labels.sort, [
        { value: "newest", label: labels.newest },
        { value: "price-asc", label: labels.priceAsc },
        { value: "price-desc", label: labels.priceDesc },
      ])}
      <button type="submit" className="btn h-12 self-end">{labels.apply}</button>
    </form>
  );
}

export function Filters(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const active = [props.values.brand, props.values.model, props.values.year, props.values.color, props.values.style].filter(Boolean).length;

  return (
    <>
      <FilterForm {...props} className="hidden gap-3 md:flex" />
      <div className="md:hidden">
        <button type="button" className="btn w-full" onClick={() => dialog.current?.showModal()}>
          {props.labels.title}
          {active > 0 && ` (${active})`}
        </button>
        <dialog
          ref={dialog}
          aria-label={props.labels.title}
          className="fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-[min(22rem,88vw)] overflow-y-auto bg-ink px-5 py-3 text-paper"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <p className="label-caps">{props.labels.title}</p>
            <button type="button" aria-label={props.close} className="p-2 text-xl" onClick={close}>
              <span aria-hidden="true">✕</span>
            </button>
          </div>
          <FilterForm {...props} className="flex flex-col gap-4 py-4 *:flex-none [&>button]:self-stretch" onApply={close} />
        </dialog>
      </div>
    </>
  );
}
