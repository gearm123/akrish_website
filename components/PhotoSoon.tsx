import Image from "next/image";

/** The business's logo, faint, behind a product that has no photo yet. */
export function LogoMark({ className }: { className: string }) {
  return <Image src="/images/brand/akrish-logo-header.svg" alt="" width={552} height={274} className={`pointer-events-none w-auto max-w-[80%] object-contain opacity-10 grayscale ${className}`} />;
}

/** The light panel in place of a product page's picture. */
export function PhotoSoon({ label }: { label: string }) {
  return (
    <div className="relative grid h-56 place-items-center overflow-hidden border border-line bg-panel md:h-80">
      <LogoMark className="absolute h-3/4" />
      <p className="relative text-lg font-bold">{label}</p>
    </div>
  );
}
