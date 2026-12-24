import Image from "@/components/VersionedImage";
import Link from "next/link";
import type { ColorOption } from "@/lib/view";

/**
 * Round colour thumbnails of the vehicle: choosing one shows the kit in that colour.
 * Past `max` the rest are counted ("+2"), and `moreHref` leads to the page that shows them all.
 */
export function Swatches({ colors, selected, onSelect, label, large = false, max = Infinity, moreHref }: { colors: ColorOption[]; selected?: string; onSelect: (id: string) => void; label: string; large?: boolean; max?: number; moreHref?: string }) {
  if (colors.length === 0) return null;
  const size = large ? "size-12" : "size-8 sm:size-9";
  const more = colors.length - max;
  const shown = colors.slice(0, max);
  // A colour chosen for the card, as by the colour filter, is never one of the hidden ones.
  const hidden = colors.slice(shown.length).find((color) => color.id === selected);
  if (hidden) shown[shown.length - 1] = hidden;
  return (
    <ul aria-label={label} className="flex flex-wrap items-center gap-1">
      {shown.map((color) => (
        <li key={color.id}>
          <button
            type="button"
            data-wa-avoid
            aria-label={color.name}
            title={color.name}
            aria-pressed={color.id === selected}
            onClick={() => onSelect(color.id)}
            className={`tap block ${size} cursor-pointer rounded-full border-2 border-transparent p-0.5 hover:border-field aria-pressed:border-paper`}
          >
            <span className="relative block size-full overflow-hidden rounded-full border border-black/20 bg-white" style={color.image ? undefined : { backgroundColor: color.hex }}>
              {color.image && <Image src={color.image} alt="" fill sizes={large ? "64px" : "48px"} className="object-cover" />}
            </span>
          </button>
        </li>
      ))}
      {more > 0 && moreHref && (
        <li>
          <Link href={moreHref} className="tap block px-1 text-sm font-bold hover:underline">
            <bdi dir="ltr">+{more}</bdi>
          </Link>
        </li>
      )}
    </ul>
  );
}
