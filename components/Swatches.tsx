import Image from "next/image";
import Link from "next/link";
import type { Sibling } from "@/lib/view";

/** Round colour thumbnails: each opens the kit in that colour. */
export function Swatches({ colors, label, large = false }: { colors: Sibling[]; label: string; large?: boolean }) {
  if (colors.length === 0) return null;
  const size = large ? "size-12" : "size-8";
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {colors.map((color) => (
        <li key={color.href}>
          <Link
            href={color.href}
            aria-label={color.name}
            title={color.name}
            aria-current={color.current ? "true" : undefined}
            className={`block ${size} rounded-full border-2 border-transparent p-0.5 hover:border-field aria-current:border-paper`}
          >
            <span className="relative block size-full overflow-hidden rounded-full border border-black/20" style={{ backgroundColor: color.hex }}>
              {color.image && <Image src={color.image} alt="" fill sizes="48px" className="object-cover" />}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
