import { actions, type Entry } from "@/lib/admin/activity";
import { UndoButton } from "./UndoButton";
import { when } from "./when";

/** `addresses`: where each was done from, for the full list only. */
export function ActivityList({ entries, addresses }: { entries: Entry[]; addresses?: boolean }) {
  if (!entries.length) return <p className="p-4 text-sm text-muted">עדיין אין פעילות.</p>;
  return (
    <ul className="divide-y divide-line">
      {entries.map((e) => (
        <li key={e.id} className="flex flex-col gap-x-4 p-4 text-sm sm:flex-row sm:items-baseline sm:justify-between">
          <span className="min-w-0 break-words">
            <b>{actions[e.action] ?? e.action}</b>
            {e.actorName && <> · {e.actorName}</>}
            {e.targetName && e.targetName !== e.actorName && <> ← <bdi>{e.targetName}</bdi></>}
            {e.changes?.map((line) => <span key={line} className="block text-muted">{line}</span>)}
          </span>
          <span className="shrink-0 text-muted">
            {when(e.at)}
            {addresses && e.ip && <> · <bdi dir="ltr">{e.ip}</bdi></>}
          </span>
          {e.undoable && <span className="mt-2 sm:mt-0"><UndoButton id={e.id} /></span>}
        </li>
      ))}
    </ul>
  );
}
