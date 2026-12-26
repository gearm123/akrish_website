import { actions, type Entry } from "@/lib/admin/activity";
import { when } from "./when";

export function ActivityList({ entries }: { entries: Entry[] }) {
  if (!entries.length) return <p className="p-4 text-sm text-muted">עדיין אין פעילות.</p>;
  return (
    <ul className="divide-y divide-line">
      {entries.map((e) => (
        <li key={e.id} className="flex flex-col gap-x-4 p-4 text-sm sm:flex-row sm:items-baseline sm:justify-between">
          <span className="min-w-0 break-words">
            <b>{actions[e.action] ?? e.action}</b>
            {e.actorName && <> · {e.actorName}</>}
            {e.targetName && e.targetName !== e.actorName && <> ← <bdi>{e.targetName}</bdi></>}
          </span>
          <span className="shrink-0 text-muted">
            {when(e.at)}
            {e.ip && <> · <bdi dir="ltr">{e.ip}</bdi></>}
          </span>
        </li>
      ))}
    </ul>
  );
}
