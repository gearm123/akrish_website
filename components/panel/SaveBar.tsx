"use client";
import { useEffect } from "react";
import type { Result } from "@/app/(panel)/admin/(shell)/content-actions";

const leave = "יש שינויים שלא נשמרו. לצאת בלי לשמור?";

/** Asks before the page is left, by address, reload or a link. */
export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    const click = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href]");
      if (link && link.getAttribute("target") !== "_blank" && !window.confirm(leave)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
}

export function Message({ result }: { result?: Result }) {
  if (!result) return null;
  return (
    <p role={result.ok ? "status" : "alert"} className={`rounded-lg border p-3 text-sm font-bold ${result.ok ? "border-green-200 bg-green-50 text-green-900" : "border-red-200 bg-red-50 text-red-900"}`}>
      {result.message}
      {result.url && (
        <>
          {" · "}
          <a href={result.url} target="_blank" rel="noopener" className="underline">לצפייה באתר</a>
        </>
      )}
      {result.fields && Object.values(result.fields).length > 1 && (
        <span className="mt-1 block font-normal">{Object.values(result.fields).slice(1).join(" · ")}</span>
      )}
    </p>
  );
}

/** The one save button, always in reach at the bottom. */
export function SaveBar({ dirty, busy, result, onSave }: { dirty: boolean; busy: boolean; result?: Result; onSave: () => void }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-4 grid gap-2 border-t border-line bg-canvas px-4 py-3 lg:-mx-8 lg:px-8">
      <Message result={dirty && result?.ok ? undefined : result} />
      <div className="flex items-center gap-3">
        <button type="button" className="btn btn-primary min-w-32" disabled={!dirty || busy} onClick={onSave}>{busy ? "שומר…" : "שמירה"}</button>
        {dirty && <span className="text-sm text-muted">יש שינויים שלא נשמרו</span>}
      </div>
    </div>
  );
}
