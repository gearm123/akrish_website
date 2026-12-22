import Link from "next/link";
import type { Faq } from "@/data/seo-content";

export type LinkGroup = { title: string; links: { name: string; href: string }[] };

type Props = {
  text?: { heading?: string; paragraphs: string[] };
  faq?: { heading: string; items: Faq[] };
  links?: LinkGroup[];
};

/** The text under the products of a listing page, its questions and answers, and links onwards. */
export function SeoContent({ text, faq, links = [] }: Props) {
  const groups = links.filter((group) => group.links.length > 0);
  return (
    <>
      {/* Beside each other on large screens, one under the other on small ones. */}
      {(text || faq) && (
        <div className="mt-14 grid items-start gap-12 lg:grid-cols-2">
        {text && (
          <section className="max-w-3xl">
            {text.heading && <h2 className="mb-4 text-2xl">{text.heading}</h2>}
            {text.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3">{paragraph}</p>
            ))}
          </section>
        )}
        {faq && (
          <section className="max-w-3xl">
            <h2 className="mb-4 border-b border-paper pb-3 text-2xl">{faq.heading}</h2>
            {faq.items.map(([question, answer]) => (
              <div key={question} className="border-b border-line py-4">
                <h3 className="text-lg normal-case!">{question}</h3>
                <p className="mt-2 text-muted">{answer}</p>
              </div>
            ))}
          </section>
        )}
        </div>
      )}
      {groups.map((group) => (
        <nav key={group.title} aria-label={group.title} className="mt-10">
          <h2 className="label-caps font-sans">{group.title}</h2>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            {group.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-block py-1 font-bold underline">
                  <bdi>{link.name}</bdi>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </>
  );
}
