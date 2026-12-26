"use client";
import { useActionState, useState } from "react";
import { addUser, changeBlock, changePassword, changeRole, deleteUser, type State } from "@/app/(panel)/admin/(shell)/users/actions";
import { MAX_PASSWORD, MIN_PASSWORD, roleNames, type Role } from "@/lib/admin/roles";
import { Field } from "./Form";
import { PageTitle } from "./PageTitle";

type User = { id: string; name: string; username: string; role: Role; roleName: string; status: "active" | "blocked"; you: boolean; lastLogin: string };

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
  const [, password, saving] = useActionState(run(changePassword), {});
  const [, block, blocking] = useActionState(run(changeBlock), {});
  const [, role, changing] = useActionState(run(changeRole), {});
  const [, remove, removing] = useActionState(run(deleteUser), {});
  const busy = addingNow || saving || blocking || changing || removing;

  return (
    <>
      <PageTitle title="משתמשים" about="כאן קובעים מי יכול להיכנס לניהול ולמסך הספק. השמות והסיסמאות לא מופיעים באתר.">
        <button type="button" className="btn btn-primary" aria-expanded={adding} onClick={() => setAdding(!adding)}>הוספת משתמש</button>
      </PageTitle>

      {state.error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">{state.error}</p>}
      {state.done && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">{state.done}</p>}

      {adding && (
        <form action={add} className="card mb-4 grid gap-3 p-4 sm:grid-cols-2">
          <Field label="שם" name="name" minLength={2} maxLength={80} autoComplete="off" />
          <Field label="שם משתמש" name="username" dir="ltr" autoComplete="off" autoCapitalize="none" minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]+" />
          <NewPassword label="סיסמה" />
          <label className="grid gap-1 text-sm font-bold">
            תפקיד
            <select name="role" className="field font-normal" defaultValue="supplier">
              <option value="supplier">{roleNames.supplier}</option>
              <option value="admin">{roleNames.admin}</option>
            </select>
          </label>
          <button type="submit" disabled={busy} className="btn btn-primary self-end">הוספה</button>
        </form>
      )}

      <ul className="card divide-y divide-line">
        {users.map((user) => (
          <li key={user.id} data-user={user.username} className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <b className="min-w-0 break-words">{user.name}</b>
              {user.you && <span className="text-xs text-muted">(אתם)</span>}
              <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-brand">{user.roleName}</span>
              {user.status === "blocked" ? (
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-900">חסום</span>
              ) : (
                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-900">פעיל</span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted">
              <bdi dir="ltr" className="break-all">{user.username}</bdi>
              <br />
              {user.lastLogin ? `כניסה אחרונה: ${user.lastLogin}` : "עוד לא נכנסו"}
            </p>
            <details className="mt-3">
              <summary className="btn cursor-pointer">שינוי סיסמה</summary>
              <form action={password} className="mt-2 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={user.id} />
                <NewPassword label={`סיסמה חדשה ל-${user.name}`} />
                <button type="submit" disabled={busy} className="btn btn-primary">שמירה</button>
              </form>
            </details>
            <div className="mt-3 flex flex-wrap gap-2">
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

/** Shown as typed: the admin has to pass it on. */
function NewPassword({ label }: { label: string }) {
  return <Field label={`${label} (לפחות ${MIN_PASSWORD} תווים)`} name="password" dir="ltr" autoComplete="off" autoCapitalize="none" spellCheck={false} minLength={MIN_PASSWORD} maxLength={MAX_PASSWORD} />;
}
