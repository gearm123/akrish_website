"use client";
import { useActionState, useState } from "react";
import { addUser, changeBlock, changeRole, deleteUser, makeLink, type State } from "@/app/(panel)/admin/(shell)/users/actions";
import { LINK_HOURS, roleNames, type Role } from "@/lib/admin/roles";
import { Field } from "./Form";
import { PageTitle } from "./PageTitle";

type User = { id: string; name: string; email: string; role: Role; roleName: string; status: "active" | "blocked"; hasPassword: boolean; you: boolean; lastLogin: string; linkUntil: string };

export function UsersView({ users }: { users: User[] }) {
  const [adding, setAdding] = useState(false);
  // One result at a time: whatever was done last.
  const [state, setState] = useState<State>({});
  const run = (action: (before: State, form: FormData) => Promise<State>) => async (before: State, form: FormData) => {
    const after = await action(before, form);
    setState(after);
    if (action === addUser && !after.error) setAdding(false);
    return after;
  };
  const [, add, addingNow] = useActionState(run(addUser), {});
  const [, link, linking] = useActionState(run(makeLink), {});
  const [, block, blocking] = useActionState(run(changeBlock), {});
  const [, role, changing] = useActionState(run(changeRole), {});
  const [, remove, removing] = useActionState(run(deleteUser), {});
  const busy = addingNow || linking || blocking || changing || removing;

  return (
    <>
      <PageTitle title="משתמשים">
        <button type="button" className="btn btn-primary" aria-expanded={adding} onClick={() => setAdding(!adding)}>הוספת משתמש</button>
      </PageTitle>

      {state.error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">{state.error}</p>}
      {state.done && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">{state.done}</p>}
      {state.link && <LinkBox key={state.link.url} {...state.link} />}

      {adding && (
        <form action={add} className="card mb-4 grid gap-3 p-4 sm:grid-cols-2">
          <Field label="שם" name="name" minLength={2} maxLength={80} autoComplete="off" />
          <Field label="דוא״ל" name="email" type="email" dir="ltr" autoComplete="off" />
          <label className="grid gap-1 text-sm font-bold">
            תפקיד
            <select name="role" className="field font-normal" defaultValue="supplier">
              <option value="supplier">{roleNames.supplier}</option>
              <option value="admin">{roleNames.admin}</option>
            </select>
          </label>
          <button type="submit" disabled={busy} className="btn btn-primary self-end">הוספה ויצירת קישור</button>
        </form>
      )}

      <ul className="card divide-y divide-line">
        {users.map((user) => (
          <li key={user.id} data-user={user.email} className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <b className="min-w-0 break-words">{user.name}</b>
              {user.you && <span className="text-xs text-muted">(אתם)</span>}
              <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-brand">{user.roleName}</span>
              {user.status === "blocked" ? (
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-900">חסום</span>
              ) : user.hasPassword ? (
                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-900">פעיל</span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">ממתין לסיסמה</span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted">
              <bdi dir="ltr" className="break-all">{user.email}</bdi>
              <br />
              {user.lastLogin ? `התחברות אחרונה: ${user.lastLogin}` : "עוד לא התחבר/ה"}
              {user.linkUntil && ` · קישור פתוח עד ${user.linkUntil}`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {user.status === "active" && (
                <Action action={link} id={user.id} busy={busy}>
                  {user.hasPassword ? "קישור לסיסמה חדשה" : "קישור לבחירת סיסמה"}
                </Action>
              )}
              <Action action={block} id={user.id} busy={busy} values={{ block: String(user.status === "active") }} confirm={user.status === "active" ? `לחסום את ${user.name}?` : undefined}>
                {user.status === "active" ? "חסימה" : "הסרת חסימה"}
              </Action>
              <Action action={role} id={user.id} busy={busy} values={{ role: user.role === "admin" ? "supplier" : "admin" }} confirm={`לשנות את התפקיד של ${user.name}?`}>
                {user.role === "admin" ? "הפיכה לספק" : "הפיכה למנהל"}
              </Action>
              <Action action={remove} id={user.id} busy={busy} confirm={`להסיר את ${user.name}? אי אפשר לבטל.`} danger>
                הסרה
              </Action>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Action({ action, id, values = {}, confirm, busy, danger, children }: { action: (form: FormData) => void; id: string; values?: Record<string, string>; confirm?: string; busy: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <form action={action} onSubmit={(e) => confirm && !window.confirm(confirm) && e.preventDefault()}>
      <input type="hidden" name="id" value={id} />
      {Object.entries(values).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button type="submit" disabled={busy} className={`btn ${danger ? "text-red-800" : ""}`}>{children}</button>
    </form>
  );
}

/** Shown once: the link cannot be read again later. */
function LinkBox({ name, url }: { name: string; url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div role="status" className="card mb-4 border-2 border-ink p-4">
      <p className="text-sm">
        <b>הקישור של {name}.</b> העתיקו ושלחו עכשיו: הוא תקף ל-{LINK_HOURS} שעות, לשימוש אחד, ולא יוצג שוב.
      </p>
      <div className="mt-3 flex gap-2">
        <input readOnly aria-label="קישור" value={url} dir="ltr" className="field min-w-0" onFocus={(e) => e.target.select()} />
        <button type="button" className="btn btn-primary shrink-0" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); }}>
          {copied ? "הועתק" : "העתקה"}
        </button>
      </div>
    </div>
  );
}
