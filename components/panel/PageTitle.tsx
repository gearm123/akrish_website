/** `about`: one sentence on what the screen controls and where that shows on the site. */
export function PageTitle({ title, about, children }: { title: string; about: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">{title}</h1>
        {children}
      </div>
      <p className="mt-1 text-muted">{about}</p>
    </div>
  );
}
