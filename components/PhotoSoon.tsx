import Image from "@/components/VersionedImage";

/** The business's logo, faint, behind a product that has no photo yet. */
export function LogoMark({ className }: { className: string }) {
  return <Image src="/images/brand/akrish-logo-header.svg" alt="" width={552} height={274} className={`pointer-events-none h-auto object-contain opacity-10 grayscale ${className}`} />;
}

/** The light panel in place of a product page's picture. */
export function PhotoSoon({ label }: { label: string }) {
  return (
    <div className="flex h-56 flex-col items-center justify-center gap-4 border border-line bg-panel md:h-80">
      <LogoMark className="w-56 max-w-[70%] md:w-72" />
      <p className="text-lg font-bold">{label}</p>
    </div>
  );
}
