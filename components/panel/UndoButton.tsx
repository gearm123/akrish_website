"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { undoAction, type Result } from "@/app/(panel)/admin/(shell)/content-actions";

/** `gone`: where to go when undoing removes what the page is about. */
export function UndoButton({ id, label = "ביטול", gone }: { id: string; label?: string; gone?: string }) {
  const [busy, start] = useTransition();
  const [result, setResult] = useState<Result>();
  const router = useRouter();
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="btn"
        disabled={busy}
        onClick={() =>
          window.confirm("לבטל את השינוי האחרון ולהחזיר את מה שהיה?") &&
          start(async () => {
            const done = await undoAction(id);
            setResult(done);
            if (done.ok && gone) router.replace(gone);
            else router.refresh();
          })
        }
      >
        {busy ? "מבטל…" : label}
      </button>
      {result && <span role="status" className="text-sm font-bold">{result.message}</span>}
    </span>
  );
}
