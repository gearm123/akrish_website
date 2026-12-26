/** What an upload is doing now, with a bar while the file is on its way. */
export type Status = { text: string; percent?: number };

export function Uploading({ status }: { status?: Status }) {
  if (!status) return null;
  return (
    <div role="status" className="grid gap-1 text-sm font-bold">
      <p>
        {status.text}
        {status.percent !== undefined && ` ${status.percent}%`}
      </p>
      <progress aria-label={status.text} max={100} value={status.percent} className="h-2 w-full max-w-64 accent-ink" />
    </div>
  );
}
