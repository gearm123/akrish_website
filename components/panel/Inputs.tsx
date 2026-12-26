"use client";
/** Labelled inputs of the editing screens, with their error under them. */
export function Input({ label, value, onChange, error, hint, long, ltr, ...rest }: { label: string; value: string; onChange: (value: string) => void; error?: string; hint?: string; long?: boolean; ltr?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  const shared = { value, dir: ltr ? "ltr" : undefined, "aria-invalid": error ? true : undefined, className: `field font-normal ${error ? "border-red-700" : ""}` };
  return (
    <label className="grid content-start gap-1 text-sm font-bold">
      {label}
      {long ? <textarea {...shared} rows={4} className={`${shared.className} py-2`} onChange={(e) => onChange(e.target.value)} /> : <input {...rest} {...shared} onChange={(e) => onChange(e.target.value)} />}
      {hint && <span className="font-normal text-muted">{hint}</span>}
      {error && <span className="text-red-800">{error}</span>}
    </label>
  );
}

export function Select({ label, value, onChange, options, error }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][]; error?: string }) {
  return (
    <label className="grid content-start gap-1 text-sm font-bold">
      {label}
      <select className="field font-normal" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([id, name]) => (
          <option key={id} value={id}>{name}</option>
        ))}
      </select>
      {error && <span className="text-red-800">{error}</span>}
    </label>
  );
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
      <input type="checkbox" className="size-5 accent-ink" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function Section({ title, about, id, children }: { title: string; about?: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card grid scroll-mt-20 gap-3 p-4">
      <div>
        <h2 className="font-black">{title}</h2>
        {about && <p className="text-sm text-muted">{about}</p>}
      </div>
      {children}
    </section>
  );
}
