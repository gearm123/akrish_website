/** Root of the private pages: Hebrew, never indexed, without the shop's header, chat or WhatsApp. */
import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import "./panel.css";

const heebo = Heebo({ variable: "--font-heebo", subsets: ["hebrew", "latin"] });

export const metadata: Metadata = { title: { default: "ניהול AKRISH", template: "%s | ניהול AKRISH" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#08070d" };

/** Read for each request, never stored. */
export const dynamic = "force-dynamic";

export default function PanelRoot({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} antialiased`}>
      <body className="min-h-dvh bg-canvas font-sans text-ink">{children}</body>
    </html>
  );
}
