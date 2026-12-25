import type { KitCardData } from "@/lib/view";
import { KitCard, type KitCardLabels } from "./KitCard";

/** Fewer than four cards share the whole row between them. */
const columns: Record<number, string> = { 1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3" };
/** A single picture card lies on its side across the row, its picture beside its words. */
const alone = "w-full sm:[&>article]:flex-row sm:[&>article]:items-center sm:[&>article]:gap-6 sm:[&>article>div:first-child]:w-2/5 sm:[&>article>div:first-child]:shrink-0";

/**
 * `row` is four across on desktop, swiped on smaller screens. `framed` is the small card of
 * the featured strip. `wide` is the listing pages' large card, without a border on desktop.
 */
export function KitGrid({ kits, labels, row = false, framed = row, wide = false }: { kits: KitCardData[]; labels: KitCardLabels; row?: boolean; framed?: boolean; wide?: boolean }) {
  // In the popular and related rows, cards with a picture come first and the small ones
  // have rows of their own, which they always fill.
  if (row && !framed) {
    const pictured = kits.filter((kit) => kit.image.src);
    const small = kits.filter((kit) => !kit.image.src);
    return (
      <div className="flex flex-col gap-4">
        {pictured.length > 0 && (
          <ul className={`no-scrollbar flex snap-x gap-4 overflow-x-auto lg:grid ${columns[pictured.length] ?? "lg:grid-cols-4"}`}>
            {pictured.map((kit) => (
              <li key={kit.id} className={`shrink-0 snap-start lg:w-auto ${pictured.length === 1 ? alone : pictured.length === 2 ? "w-[72%] sm:w-[calc(50%-0.5rem)]" : "w-[72%] sm:w-[44%]"}`}>
                <KitCard kit={kit} labels={labels} wide={wide} />
              </li>
            ))}
          </ul>
        )}
        {small.length > 0 && (
          <ul className="flex flex-wrap gap-4">
            {small.map((kit) => (
              <li key={kit.id} className="min-w-0 grow basis-full sm:basis-[calc(50%-0.5rem)] lg:basis-[calc(25%-0.75rem)]">
                <KitCard kit={kit} labels={labels} wide={wide} />
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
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
