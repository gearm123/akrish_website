import type { SocialId, SocialItem } from "@/lib/media";

const icons: Record<SocialId, React.ReactNode> = {
  facebook: <path d="M14 21v-8h3l.5-3H14V8.5c0-1 .5-1.5 1.6-1.5H18V4.2a17 17 0 0 0-2.6-.2C12.8 4 11 5.6 11 8.300V10H8v3h3v8" />,
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17 7h.01" />
    </>
  ),
  tiktok: <path d="M14 4v11.500a4 4 0 1 1-4-4M14 4c.4 2.8 2.3 4.6 5 4.9" />,
  youtube: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10 9.500v5l4.5-2.500z" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M4 20l1.3-4.200a8.5 8.5 0 1 1 3 3z" />
      <path d="M9 8.500c0 3.5 3 6.5 6.5 6.500l1-1.7-2.3-1.1-1 1c-1.3-.6-2.2-1.5-2.8-2.800l1-1-1.1-2.400z" />
    </>
  ),
};

type Props = { items: SocialItem[]; labels: { social: string; newTab: string; placeholder: string }; className?: string };

export function SocialLinks({ items, labels, className = "" }: Props) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={labels.social} className={`flex flex-wrap items-center gap-1 ${className}`}>
      {items.map(({ id, name, href }) => {
        const icon = (
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {icons[id]}
          </svg>
        );
        return (
          <li key={id}>
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${name} (${labels.newTab})`} className="grid size-9 place-items-center hover:text-paper">
                {icon}
              </a>
            ) : (
              <span role="img" aria-label={`${name} (${labels.placeholder})`} title={`${name} (${labels.placeholder})`} className="grid size-9 place-items-center rounded-full border border-dashed border-field opacity-60">
                {icon}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
