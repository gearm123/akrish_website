"use client";

const messages: Record<string, string> = {
  INVALID_USERNAME_OR_PASSWORD: "שם המשתמש או הסיסמה שגויים.",
  INVALID_USERNAME: "שם המשתמש או הסיסמה שגויים.",
  USERNAME_TOO_SHORT: "שם המשתמש או הסיסמה שגויים.",
  USERNAME_TOO_LONG: "שם המשתמש או הסיסמה שגויים.",
  USER_BLOCKED: "החשבון חסום. פנו למנהל.",
};

/** Calls /api/auth/…; `error` is what to show when it did not work. */
export async function post(path: string, body: Record<string, unknown>): Promise<{ data?: { user?: { role?: string } }; error?: string }> {
  try {
    const response = await fetch(`/api/auth/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => null);
    if (response.ok) return { data };
    if (response.status === 429) return { error: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות." };
    return { error: messages[data?.code] ?? "הפעולה נכשלה. נסו שוב." };
  } catch {
    return { error: "אין חיבור. בדקו את האינטרנט ונסו שוב." };
  }
}
