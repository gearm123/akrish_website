import type { KitCardData } from "@/lib/view";
import { KitCard, type KitCardLabels } from "./KitCard";

/** `row` is the featured strip: four across on desktop, swiped on smaller screens. */
export function KitGrid({ kits, labels, row = false }: { kits: KitCardData[]; labels: KitCardLabels; row?: boolean }) {
  return (
    <ul className={row ? "no-scrollbar flex snap-x gap-4 overflow-x-auto lg:grid lg:grid-cols-4" : "grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4"}>
      {kits.map((kit) => (
        <li key={kit.id} className={row ? "w-[72%] shrink-0 snap-start sm:w-[44%] lg:w-auto" : undefined}>
          <KitCard kit={kit} labels={labels} framed={row} />
        </li>
      ))}
    </ul>
  );
}
