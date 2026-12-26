import { blocks, spans, type Span } from "@/lib/rich";

const inline = (list: Span[]) =>
  list.map((span, i) => {
    const words = span.bold ? <strong key={i}>{span.text}</strong> : span.text;
    if (!span.href) return words;
    const outside = /^https?:/i.test(span.href);
    return (
      <a key={i} href={span.href} className="underline" {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {words}
      </a>
    );
  });

/** One line with bold and links, inside an element of the caller's. */
export const RichLine = ({ text }: { text: string }) => <>{inline(spans(text.replace(/^\s*- /, "")))}</>;

/** Paragraphs and lists. `className` goes on each, so a text reads as it did before it could be formatted. */
export function RichText({ text, className = "", gap = "mt-3" }: { text: string | string[]; className?: string; gap?: string }) {
  return (
    <>
      {blocks(text).map((block, i) =>
        block.list ? (
          <ul key={i} className={`${gap} list-disc space-y-1 ps-5 first:mt-0 ${className}`}>
            {block.lines.map((line, at) => <li key={at}>{inline(line)}</li>)}
          </ul>
        ) : (
          <p key={i} className={`${gap} first:mt-0 ${className}`}>{inline(block.lines[0])}</p>
        ),
      )}
    </>
  );
}
