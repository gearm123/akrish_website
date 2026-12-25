import type { ReactNode } from "react";
import { keep } from "@/lib/keep";

type Props = { id: string; eyebrow: string; title: string; children?: ReactNode };

/** Small label above a section heading, with an optional action at the far end. */
export function SectionHeading({ id, eyebrow, title, children }: Props) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="label-caps mb-2 text-muted">{eyebrow}</p>
        <h2 id={id} className="text-3xl md:text-5xl">{keep(title)}</h2>
      </div>
      {children}
    </div>
  );
}
