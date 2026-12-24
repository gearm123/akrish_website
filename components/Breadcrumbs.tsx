import Link from "next/link";
import { localePath } from "@/lib/i18n";
import type { Crumb } from "@/lib/jsonld";
import type { Lang } from "@/lib/types";

export function Breadcrumbs({ lang, crumbs, label }: { lang: Lang; crumbs: Crumb[]; label: string }) {
  return (
    <nav aria-label={label}>
      <ol className="label-caps flex flex-wrap gap-x-2 text-xs lg:text-[0.6875rem] text-muted">
        {crumbs.map((crumb, i) => (
          <li key={crumb.path} className="flex gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === crumbs.length - 1 ? (
              <span aria-current="page">{crumb.name}</span>
            ) : (
              <Link href={localePath(lang, crumb.path)} className="tap hover:underline">{crumb.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
