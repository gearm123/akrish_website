"use client";

import { useState, type FormEvent } from "react";
import { postJson } from "@/lib/api-client";
import type { Lang } from "@/lib/types";

type Labels = { newsletterPlaceholder: string; subscribe: string; subscribed: string; subscribedTest: string; subscribeFailed: string };

export function NewsletterForm({ lang, labels }: { lang: Lang; labels: Labels }) {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setResult("");
    try {
      const { test } = await postJson<{ test: boolean }>("/api/newsletter", { email, language: lang });
      setResult(test ? labels.subscribedTest : labels.subscribed);
    } catch {
      setResult(labels.subscribeFailed);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          type="email"
          dir="ltr"
          required
          maxLength={120}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label={labels.newsletterPlaceholder}
          placeholder={labels.newsletterPlaceholder}
          className="min-w-0 flex-[999_1_15rem] rounded-[3px] border border-field bg-black px-3 py-2 text-sm"
        />
        <button type="submit" className="label-caps grow cursor-pointer rounded-[3px] bg-white px-4 py-3 text-black">
          {labels.subscribe}
        </button>
      </div>
      <p role="status" className="mt-2 text-sm">{result}</p>
    </form>
  );
}
