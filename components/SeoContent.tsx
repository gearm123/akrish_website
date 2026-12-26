import Link from "next/link";
import type { Faq } from "@/lib/content/types";
import { keep } from "@/lib/keep";

export type LinkGroup = { title: string; links: { name: string; href: string }[] };

type Props = {
  text?: { heading?: string; paragraphs: string[] };
  faq?: { heading: string; items: Faq[] };
  links?: LinkGroup[];
};

/** The text under the products of a listing page, its questions and answers, and links onwards. */
export function SeoContent({ text, faq, links = [] }: Props) {
  const groups = links.filter((group) => group.links.length > 0);
  const navs = groups.map((group) => (
    <nav key={group.title} aria-label={group.title}>
      <h2 className="label-caps font-sans">{group.title}</h2>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {group.links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="inline-block py-1 max-lg:py-2.5 font-bold underline">
              <bdi>{link.name}</bdi>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  ));
  // Beside the text go the questions, or without them the links.
  const linksBeside = Boolean(text) && !faq && groups.length > 0;
  return (
    <>
      {/* Across the full width on large screens, one under the other on small ones. */}
      {(text || faq) && (
        <div className="mt-14 grid items-start gap-12 lg:grid-cols-2">
          {text && (
            <section data-page-text className="max-w-3xl lg:max-w-none">
              {text.heading && <h2 className="mb-4 text-2xl">{keep(text.heading)}</h2>}
              {text.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 first:mt-0">{paragraph}</p>
              ))}
            </section>
          )}
          {faq && (
            <section className="max-w-3xl lg:max-w-none">
              <h2 className="mb-4 border-b border-paper pb-3 text-2xl">{faq.heading}</h2>
              {faq.items.map(([question, answer]) => (
                <div key={question} className="border-b border-line py-4">
                  <h3 className="text-lg normal-case!">{keep(question)}</h3>
                  <p className="mt-2 text-muted">{answer}</p>
                </div>
              ))}
            </section>
          )}
          {linksBeside && <div className="space-y-8">{navs}</div>}
        </div>
      )}
      {!linksBeside && navs.length > 0 && <div className="mt-10 space-y-10">{navs}</div>}
    </>
  );
}
