import { socialItems } from "@/lib/media";

/** Floats in the corner; on phones it has its own strip, so it never sits on content. */
export function WhatsAppButton({ label }: { label: string }) {
  const href = socialItems().find((item) => item.id === "whatsapp")?.href;
  if (!href) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-end border-t border-line bg-ink px-4 md:inset-x-auto md:end-5 md:bottom-5 md:h-auto md:border-0 md:bg-transparent md:p-0">
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-12 place-items-center rounded-full bg-[#ffe600] text-[#111] shadow-lg">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 20l1.3-4.2a8.5 8.5 0 1 1 3 3z" />
          <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.7-2.3-1.1-1 1c-1.3-.6-2.2-1.5-2.8-2.8l1-1-1.1-2.4z" />
        </svg>
      </a>
    </div>
  );
}
