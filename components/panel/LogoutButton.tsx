"use client";
import { useState } from "react";
import { post } from "./post";

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className="min-h-11 shrink-0 cursor-pointer rounded-lg border border-white/30 px-3 text-sm font-bold hover:bg-white/10 disabled:opacity-55"
      onClick={async () => {
        setBusy(true);
        const { error } = await post("sign-out", {});
        if (error) {
          window.alert(error);
          setBusy(false);
        } else window.location.replace("/login");
      }}
    >
      יציאה
    </button>
  );
}
