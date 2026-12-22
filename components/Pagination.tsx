import Link from "next/link";
import { fill } from "@/lib/i18n";

type Props = {
  page: number;
  pages: number;
  href: (page: number) => string;
  labels: { pagination: string; previous: string; next: string; page: string };
};

const item = "grid min-h-11 min-w-11 place-items-center rounded-[3px] border-2 px-3 font-bold";

export function Pagination({ page, pages, href, labels }: Props) {
  if (pages < 2) return null;
  return (
    <nav aria-label={labels.pagination} className="mt-10">
      <ul className="flex flex-wrap justify-center gap-2">
        {page > 1 && (
          <li>
            <Link href={href(page - 1)} rel="prev" className={`${item} border-line hover:border-paper`}>{labels.previous}</Link>
          </li>
        )}
        {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
          <li key={n}>
            <Link
              href={href(n)}
              aria-label={fill(labels.page, { page: String(n) })}
              aria-current={n === page ? "page" : undefined}
              className={`${item} ${n === page ? "border-paper bg-paper text-ink" : "border-line hover:border-paper"}`}
            >
              {n}
            </Link>
          </li>
        ))}
        {page < pages && (
          <li>
            <Link href={href(page + 1)} rel="next" className={`${item} border-line hover:border-paper`}>{labels.next}</Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
