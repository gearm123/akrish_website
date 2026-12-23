import Image from "next/image";
import type { ColorOption } from "@/lib/view";

/** Round colour thumbnails of the vehicle: choosing one shows the kit in that colour. */
export function Swatches({ colors, selected, onSelect, label, large = false }: { colors: ColorOption[]; selected?: string; onSelect: (id: string) => void; label: string; large?: boolean }) {
  if (colors.length === 0) return null;
  const size = large ? "size-14" : "size-9";
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {colors.map((color) => (
        <li key={color.id}>
          <button
            type="button"
            aria-label={color.name}
            title={color.name}
            aria-pressed={color.id === selected}
            onClick={() => onSelect(color.id)}
            className={`block ${size} cursor-pointer rounded-full border-2 border-transparent p-0.5 hover:border-field aria-pressed:border-paper`}
          >
            <span className="relative block size-full overflow-hidden rounded-full border border-black/20 bg-white" style={color.image ? undefined : { backgroundColor: color.hex }}>
              {color.image && <Image src={color.image} alt="" fill sizes={large ? "64px" : "48px"} className="object-cover" />}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
