"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { NavModel } from "@/lib/view";

export type FinderBrand = { name: string; models: NavModel[] };
type Labels = { brand: string; model: string; year: string; choose: string; submit: string };

const field = "mt-1 w-full rounded border border-field bg-ink px-3 py-3 disabled:opacity-50";

export function KitFinder({ brands, labels }: { brands: FinderBrand[]; labels: Labels }) {
  const router = useRouter();
  const [brandName, setBrand] = useState("");
  const [href, setModel] = useState("");
  const [year, setYear] = useState("");
  const brand = brands.find((b) => b.name === brandName);
  const model = brand?.models.find((m) => m.href === href);

  return (
    <form
      className="grid items-end gap-4 md:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (model && year) router.push(model.href);
      }}
    >
      <label className="font-bold">
        {labels.brand}
        <select required value={brandName} className={field} onChange={(e) => { setBrand(e.target.value); setModel(""); setYear(""); }}>
          <option value="">{labels.choose}</option>
          {brands.map((b) => <option key={b.name}>{b.name}</option>)}
        </select>
      </label>
      <label className="font-bold">
        {labels.model}
        <select required disabled={!brand} value={href} className={field} onChange={(e) => { setModel(e.target.value); setYear(""); }}>
          <option value="">{labels.choose}</option>
          {brand?.models.map((m) => <option key={m.href} value={m.href}>{m.name}</option>)}
        </select>
      </label>
      <label className="font-bold">
        {labels.year}
        <select required disabled={!model} value={year} className={field} onChange={(e) => setYear(e.target.value)}>
          <option value="">{labels.choose}</option>
          {model?.years.map((y) => <option key={y}>{y}</option>)}
        </select>
      </label>
      <button type="submit" className="rounded bg-accent px-6 py-3 font-extrabold text-white">{labels.submit}</button>
    </form>
  );
}
