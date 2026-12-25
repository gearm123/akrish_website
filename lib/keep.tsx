/**
 * A heading or card name whose brand and model names never break at a hyphen: "ל-CAN-AM",
 * "Sea-Doo", "קאן-אם", "MT-07", "4-seat". An ordinary compound, "Factory-match", may still
 * wrap, as it can be wider than its column. The text itself is unchanged.
 */
export const keep = (text: string) =>
  text.split(/(\S*-\S*)/).map((part, i) =>
    i % 2 && !/[A-Za-z]{3}-[a-z]{3}/.test(part) ? <span key={i} className="whitespace-nowrap">{part}</span> : part,
  );
