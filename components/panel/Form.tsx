"use client";
import { useState } from "react";

/** A form that is sent by `send`, which answers with what went wrong, if anything. */
export function Form({ button, send, children }: { button: string; send: (values: Record<string, string>) => Promise<string | undefined>; children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      // post: without scripts, a password must not end up in the address.
      method="post"
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        const failed = await send(Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>);
        // A success leaves the page, so the button stays off.
        if (failed) {
          setError(failed);
          setBusy(false);
        }
      }}
    >
      {children}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={busy}>{button}</button>
    </form>
  );
}

export function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1 text-sm font-bold">
      {label}
      <input required className="field font-normal" {...input} />
    </label>
  );
}
