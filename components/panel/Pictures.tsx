"use client";
import Image from "@/components/VersionedImage";
import { useState } from "react";
import { moved, useDrag } from "./useDrag";

/** A big phone photo is made smaller here, so that it can be sent. */
async function fit(file: File): Promise<Blob> {
  if (file.size < 4_000_000) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [Math.round(bitmap.width * scale), Math.round(bitmap.height * scale)];
  const draw = canvas.getContext("2d")!;
  draw.fillStyle = "#fff";
  draw.fillRect(0, 0, canvas.width, canvas.height);
  draw.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((done, failed) => canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error("canvas"))), "image/jpeg", 0.9));
}

export async function send(file: File): Promise<string> {
  const body = new FormData();
  const video = file.type.startsWith("video/");
  if (video && file.size > 5_000_000) throw new Error("הסרטון גדול מ-5MB. קצרו אותו או הקטינו את האיכות.");
  body.set("file", new File([video ? file : await fit(file)], video ? "video" : "picture", { type: file.type }));
  const response = await fetch("/api/admin/pictures", { method: "POST", body });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "ההעלאה לא הצליחה. נסו שוב.");
  return data.src;
}

export function Thumb({ src }: { src: string }) {
  return <Image src={src} alt="" width={240} height={180} unoptimized className="aspect-[4/3] w-full rounded-lg border border-line bg-white object-contain" />;
}

export function FileButton({ label, multiple, disabled, onFiles, primary, accept = "image/*" }: { accept?: string; label: string; multiple?: boolean; disabled: boolean; onFiles: (files: File[]) => void; primary?: boolean }) {
  return (
    <label className={`btn relative ${primary ? "btn-primary" : ""}`}>
      {label}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </label>
  );
}

export const NOW = "זו התמונה שמופיעה עכשיו";

/** `main`: the first is the main picture. `single`: one picture only. `current`: what the site shows while there is none. */
export function Pictures({ value, onChange, single, main, current, label = "העלאת תמונות" }: { current?: string; value: string[]; onChange: (next: string[]) => void; single?: boolean; main?: boolean; label?: string }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const drag = useDrag((from, to) => onChange(moved(value, from, to)));

  async function upload(files: File[], replace?: number) {
    setError("");
    let list = value;
    for (const [i, file] of files.entries()) {
      setBusy(`מעלה תמונה ${i + 1} מתוך ${files.length}…`);
      try {
        const src = await send(file);
        list = replace !== undefined ? list.map((old, at) => (at === replace ? src : old)) : single ? [src] : [...list.filter((old) => old !== src), src];
        onChange(list);
      } catch (failed) {
        setError(`${file.name}: ${(failed as Error).message}`);
      }
    }
    setBusy("");
  }

  return (
    <div className="grid gap-2">
      {value.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {value.map((src, i) => (
            <li key={src} data-sort={i} className="grid content-start gap-1">
              <div className="relative">
                <Thumb src={src} />
                {main && i === 0 && <span className="absolute start-1 top-1 rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-brand">ראשית</span>}
              </div>
              <div className="flex flex-wrap gap-1">
                {!single && value.length > 1 && (
                  <>
                    <button type="button" aria-label="גרירה לשינוי הסדר" className="btn cursor-grab px-3" {...drag(i)}>⠿</button>
                    <button type="button" aria-label="הזזה אחורה" className="btn px-3" disabled={i === 0} onClick={() => onChange(moved(value, i, i - 1))}>→</button>
                    <button type="button" aria-label="הזזה קדימה" className="btn px-3" disabled={i === value.length - 1} onClick={() => onChange(moved(value, i, i + 1))}>←</button>
                  </>
                )}
                {main && i > 0 && <button type="button" className="btn px-3" onClick={() => onChange(moved(value, i, 0))}>לראשית</button>}
                <FileButton label="החלפה" disabled={Boolean(busy)} onFiles={(files) => upload(files.slice(0, 1), i)} />
                <button type="button" className="btn px-3 text-red-800" onClick={() => window.confirm("למחוק את התמונה?") && onChange(value.filter((_, at) => at !== i))}>מחיקה</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!value.length && current && (
        <div className="grid w-44 gap-1">
          <Thumb src={current} />
          <p className="text-sm text-muted">{NOW}</p>
          <FileButton primary label="החלפה" disabled={Boolean(busy)} onFiles={(files) => upload(files.slice(0, 1))} />
        </div>
      )}
      {!(single && value.length) && !(!value.length && current) && (
        <div>
          <FileButton primary label={label} multiple={!single} disabled={Boolean(busy)} onFiles={(files) => upload(single ? files.slice(0, 1) : files)} />
        </div>
      )}
      {busy && <p role="status" className="text-sm font-bold">{busy}</p>}
      {error && <p role="alert" className="text-sm font-bold text-red-800">{error}</p>}
    </div>
  );
}
