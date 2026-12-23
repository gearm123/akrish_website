import type { Metadata } from "next";
import { Archivo_Black, Heebo, Jost } from "next/font/google";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ReferralCapture } from "@/components/ReferralCapture";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { dirOf, getDictionary, isLang, langs } from "@/lib/i18n";
import { ogImage, siteLive, siteUrl } from "@/lib/seo";
import "../globals.css";

const archivo = Archivo_Black({ variable: "--font-archivo", subsets: ["latin"], weight: "400" });
const heebo = Heebo({ variable: "--font-heebo", subsets: ["hebrew", "latin"] });
// Jost has no Hebrew; its fallback is declared in globals.css so Heebo gets those glyphs.
const jost = Jost({ variable: "--font-jost", subsets: ["latin"], adjustFontFallback: false });

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return {
    metadataBase: new URL(siteUrl),
    robots: { index: siteLive, follow: true },
    // For pages without their own, such as the not-found page.
    openGraph: { images: [ogImage("page", isLang(lang) ? lang : "he")] },
  };
}

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <html lang={lang} dir={dirOf(lang)} className={`${heebo.variable} ${jost.variable} ${archivo.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans pb-16">
        <a href="#main" className="sr-only z-40 bg-paper p-3 font-bold text-ink focus:not-sr-only focus:absolute focus:start-2 focus:top-2">
          {t.skipToContent}
        </a>
        <ReferralCapture />
        <Header lang={lang} />
        <main id="main" className="flex-1">{children}</main>
        <Footer lang={lang} />
        <WhatsAppButton text={t.media.chat} label={`${t.media.chat} – WhatsApp (${t.media.newTab})`} />
      </body>
    </html>
  );
}
