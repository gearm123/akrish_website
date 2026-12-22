import Image from "next/image";
import { homeMedia } from "@/lib/home";

/** The logo file once there is one, the name in type until then. Size it with `className`. */
export function Logo({ name, className, imageClassName }: { name: string; className: string; imageClassName: string }) {
  const { logo } = homeMedia;
  if (!logo) return <span className={`font-[family-name:var(--font-heebo)] font-black italic tracking-wider ${className}`}>{name}</span>;
  return <Image src={logo.src} alt={name} width={logo.width} height={logo.height} sizes="200px" className={`w-auto ${imageClassName}`} />;
}
