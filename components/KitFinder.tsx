"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { NavModel } from "@/lib/view";

export type FinderBrand = { name: string; groups: { name: string; models: NavModel[] }[] };
type Labels = { brand: string; model: string; year: string; chooseBrand: string; brandFirst: string; chooseModel: string; modelFirst: string; chooseYear: string; submit: string; noYear: string };

const field = "mt-3 block h-14 w-full rounded-[3px] border border-field bg-white px-4 text-base text-[#111] disabled:border-transparent disabled:bg-white/10 disabled:text-white/60";

function Step({ n, children }: { n: number; children: string }) {
  return (
    <span className="label-caps">
      <span aria-hidden="true" className="me-2 text-accent">{`0${n}`}</span>
      {children}
    </span>
  );
}

export function KitFinder({ brands, labels }: { brands: FinderBrand[]; labels: Labels }) {
  const router = useRouter();
  const [brandName, setBrand] = useState("");
  const [href, setModel] = useState("");
  const [year, setYear] = useState("");
  const brand = brands.find((b) => b.name === brandName);
  const model = brand?.groups.flatMap((g) => g.models).find((m) => m.href === href);

  // A model without known years skips the year. The field keeps its place, so nothing moves.
  const needsYear = Boolean(model?.years.length);
  const ready = Boolean(model && (year || !needsYear));

  return (
    <form
      className="grid items-end gap-4 md:grid-cols-4 [&_option]:bg-white [&_option]:text-[#111]"
      onSubmit={(e) => {
        e.preventDefault();
        if (model && ready) router.push(needsYear ? `${model.href}?year=${year}` : model.href);
      }}
    >
      <label>
        <Step n={1}>{labels.brand}</Step>
        <select required value={brandName} className={field} onChange={(e) => { setBrand(e.target.value); setModel(""); setYear(""); }}>
          <option value="">{labels.chooseBrand}</option>
          {brands.map((b) => <option key={b.name}>{b.name}</option>)}
        </select>
      </label>
      <label>
        <Step n={2}>{labels.model}</Step>
        <select required disabled={!brand} value={href} className={field} onChange={(e) => { setModel(e.target.value); setYear(""); }}>
          <option value="">{brand ? labels.chooseModel : labels.brandFirst}</option>
          {brand?.groups.map((group) => (
            <optgroup key={group.name} label={group.name}>
              {group.models.map((m) => <option key={m.href} value={m.href}>{m.name}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <label>
        <Step n={3}>{labels.year}</Step>
        <select required={needsYear} disabled={!needsYear} value={year} className={field} onChange={(e) => setYear(e.target.value)}>
          <option value="">{!model ? labels.modelFirst : needsYear ? labels.chooseYear : labels.noYear}</option>
          {model?.years.map((y) => <option key={y}>{y}</option>)}
        </select>
      </label>
      <button type="submit" data-wa-avoid disabled={!ready} className="btn h-14 cursor-pointer disabled:pointer-events-none disabled:cursor-default disabled:opacity-50">{labels.submit}</button>
    </form>
  );
}
