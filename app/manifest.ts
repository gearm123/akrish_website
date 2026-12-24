import type { MetadataRoute } from "next";
import { versioned } from "@/lib/asset";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AKRISH",
    short_name: "AKRISH",
    start_url: "/",
    background_color: "#08070d",
    theme_color: "#08070d",
    icons: [
      { src: versioned("/images/brand/akrish-icon.svg"), sizes: "any", type: "image/svg+xml" },
      { src: versioned("/images/brand/akrish-icon.png"), sizes: "512x512", type: "image/png" },
    ],
  };
}
