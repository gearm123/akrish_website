import type { KitCardData } from "@/lib/view";
import { KitCard, type KitCardLabels } from "./KitCard";

/**
 * `row` is four across on desktop, swiped on smaller screens. `framed` is the small card of
 * the featured strip. `wide` is the listing pages' large card, without a border on desktop.
 */
export function KitGrid({ kits, labels, row = false, framed = row, wide = false }: { kits: KitCardData[]; labels: KitCardLabels; row?: boolean; framed?: boolean; wide?: boolean }) {
  // Beside a large card, a small one keeps its own height.
  const mixed = kits.some((kit) => kit.image.src);
  return (
    <ul className={row ? "no-scrollbar flex snap-x gap-4 overflow-x-auto lg:grid lg:grid-cols-4" : `grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 ${wide ? "lg:gap-x-4" : ""}`}>
      {kits.map((kit) => (
        <li key={kit.id} className={`${row ? "w-[72%] shrink-0 snap-start sm:w-[44%] lg:w-auto" : ""} ${mixed && !framed && !kit.image.src ? "self-start" : ""}`}>
          <KitCard kit={kit} labels={labels} framed={framed} wide={wide} />
        </li>
      ))}
    </ul>
  );
}
