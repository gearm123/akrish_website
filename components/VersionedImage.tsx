import Image from "next/image";
import type { ComponentProps } from "react";
import { versioned } from "@/lib/asset";

/** next/image for the site's own pictures. Use it everywhere in place of next/image. */
export default function VersionedImage({ src, alt, ...props }: ComponentProps<typeof Image>) {
  return <Image {...props} alt={alt} src={typeof src === "string" ? versioned(src) : src} />;
}
