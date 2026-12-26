import Link from "next/link";
import { localePath } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionary";
import type { Lang } from "@/lib/types";

/** Printing, supply time and the guides: above the footer of the product and listing pages. */
/** `quoted`: nothing here has a price, so no supply time is promised. */
export function InfoStrip({ lang, quoted = false }: { lang: Lang; quoted?: boolean }) {
  const t = getDictionary(lang);
  const items = [
    { title: t.product.printedTitle, text: t.why.items[1].text },
    quoted ? { title: t.product.quotedTitle, text: t.product.quotedSupply } : { title: t.product.supplyTitle, text: t.product.supply },
  ];
  return (
    <ul className="wrap grid gap-6 border-t border-line py-10 md:grid-cols-3">
      {items.map((item) => (
        <li key={item.title}>
          <p className="label-caps">{item.title}</p>
          <p data-shared className="mt-2 text-sm text-muted">{item.text}</p>
        </li>
      ))}
      <li>
        <p className="label-caps">{t.guides.title}</p>
        <Link href={localePath(lang, "/installation")} className="btn mt-3">{t.product.guidesLink}</Link>
      </li>
    </ul>
  );
}
