import type { ReactNode } from "react";

/** A section that opens on demand. Its text is the same on every product page. */
export function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-b border-line">
      <summary className="label-caps flex min-h-12 cursor-pointer items-center justify-between gap-3">
        {title}
        <span aria-hidden="true" className="size-2 shrink-0 rotate-45 border-r-2 border-b-2 border-current group-open:rotate-[225deg]" />
      </summary>
      <section data-shared className="pb-4">{children}</section>
    </details>
  );
}
