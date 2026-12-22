import type { KitCardData } from "@/lib/view";
import { KitCard, type KitCardLabels } from "./KitCard";

export function KitGrid({ kits, labels }: { kits: KitCardData[]; labels: KitCardLabels }) {
  return (
    <ul className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {kits.map((kit) => (
        <li key={kit.id}>
          <KitCard kit={kit} labels={labels} />
        </li>
      ))}
    </ul>
  );
}
