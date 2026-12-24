import Image from "@/components/VersionedImage";
import Link from "next/link";
import { localePath } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

/** The customer's logo, linking home: 42px high on phones, 56px from tablets up. */
export function Logo({ lang, name, className = "" }: { lang: Lang; name: string; className?: string }) {
  return (
    <Link href={localePath(lang, "/")} dir="ltr" className={`shrink-0 ${className}`}>
      <Image src="/images/brand/akrish-logo-header.svg" alt={name} width={552} height={274} loading="eager" className="h-[42px] w-auto md:h-14" />
    </Link>
  );
}
