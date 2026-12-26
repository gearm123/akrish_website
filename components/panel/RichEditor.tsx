"use client";
/** Bold, lists and links, shown as they will look. Saved as the markup of lib/rich.ts, never as HTML. */
import { useEffect, useRef } from "react";
import { blocks, safeHref, type Span } from "@/lib/rich";

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (spans: Span[]) =>
  spans.map((s) => {
    const words = s.bold ? `<b>${escape(s.text)}</b>` : escape(s.text);
    return s.href ? `<a href="${escape(s.href)}">${words}</a>` : words;
  }).join("");
const toHtml = (value: string) =>
  blocks(value).map((b) => (b.list ? `<ul>${b.lines.map((line) => `<li>${inline(line)}</li>`).join("")}</ul>` : `<div>${inline(b.lines[0])}</div>`)).join("");

/** The editor's content back to lines of markup. */
function toMarkup(root: Node): string {
  const lines: string[] = [""];
  const add = (text: string) => void (lines[lines.length - 1] += text);
  const newLine = () => void (lines[lines.length - 1] !== "" && lines.push(""));
  function walk(node: Node, bold: boolean) {
    if (node.nodeType === Node.TEXT_NODE) return add((node.textContent ?? "").replace(/[\n ]/g, " "));
    if (!(node instanceof HTMLElement)) return;
    const tag = node.tagName;
    if (tag === "BR") return void lines.push("");
    if (tag === "DIV" || tag === "P" || tag === "LI" || tag === "UL" || tag === "OL") newLine();
    if (tag === "LI") add("- ");
    const strong = !bold && (tag === "B" || tag === "STRONG" || Number(node.style.fontWeight) >= 600);
    const href = tag === "A" ? (node.getAttribute("href") ?? "") : "";
    const start = lines[lines.length - 1].length;
    const at = lines.length;
    node.childNodes.forEach((child) => walk(child, bold || strong));
    if ((strong || (href && safeHref(href))) && at === lines.length) {
      const inner = lines[at - 1].slice(start);
      if (inner.trim()) lines[at - 1] = lines[at - 1].slice(0, start) + (strong ? `**${inner}**` : `[${inner}](${href})`);
    }
    if (tag === "DIV" || tag === "P" || tag === "LI" || tag === "UL" || tag === "OL") newLine();
  }
  root.childNodes.forEach((child) => walk(child, false));
  return lines.map((line) => line.trim()).filter((line) => line && line !== "-").join("\n");
}

/** Kept from taking the selection away from the text. */
function Tool({ name, onClick, children }: { name: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="btn min-h-9 px-3" aria-label={name} title={name} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{children}</button>
  );
}

export function RichEditor({ label, value, onChange, ltr, hint }: { label: string; value: string; onChange: (value: string) => void; ltr?: boolean; hint?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const written = useRef<string | null>(null);
  // Only a value from outside (load, save, undo) is drawn again: redrawing while typing would move the cursor.
  useEffect(() => {
    if (value !== written.current && box.current) box.current.innerHTML = toHtml(value);
    written.current = value;
  }, [value]);
  const changed = () => {
    written.current = toMarkup(box.current!);
    onChange(written.current);
  };
  const run = (command: string, argument?: string) => {
    document.execCommand(command, false, argument);
    changed();
  };
  const link = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !box.current?.contains(selection.anchorNode)) return window.alert("סמנו קודם את המילים שיהפכו לקישור.");
    const range = selection.getRangeAt(0).cloneRange();
    let href = window.prompt("כתובת הקישור (אפשר להדביק)", "https://")?.trim();
    if (!href || href === "https://") return;
    if (/^www\./i.test(href)) href = `https://${href}`;
    if (!safeHref(href)) return window.alert("הכתובת צריכה להתחיל ב-https:// או ב-/ (דף באתר).");
    selection.removeAllRanges();
    selection.addRange(range);
    run("createLink", href);
  };
  return (
    <div className="grid content-start gap-1 text-sm font-bold">
      <span>{label}</span>
      <div className="flex gap-1">
        <Tool name="הדגשה" onClick={() => run("bold")}><b>B</b></Tool>
        <Tool name="רשימה" onClick={() => run("insertUnorderedList")}>• רשימה</Tool>
        <Tool name="קישור" onClick={link}>קישור</Tool>
        <Tool name="הסרת קישור" onClick={() => run("unlink")}>בלי קישור</Tool>
      </div>
      <div
        ref={box}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        dir={ltr ? "ltr" : "rtl"}
        className="field max-h-80 min-h-24 overflow-y-auto py-2 font-normal [&_a]:underline [&_ul]:list-disc [&_ul]:ps-5"
        onInput={changed}
        onPaste={(e) => {
          // Words only: nothing of another page's styling.
          e.preventDefault();
          run("insertText", e.clipboardData.getData("text/plain"));
        }}
      />
      {hint && <span className="font-normal text-muted">{hint}</span>}
    </div>
  );
}
