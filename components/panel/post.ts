"use client";

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "כתובת הדוא״ל או הסיסמה שגויים.",
  INVALID_EMAIL: "כתובת הדוא״ל אינה תקינה.",
  USER_BLOCKED: "החשבון חסום. פנו למנהל.",
  INVALID_TOKEN: "הקישור פג תוקף או כבר נוצל. בקשו מהמנהל קישור חדש.",
  WRONG_CODE: "קוד ההקמה שגוי.",
  PASSWORD_TOO_SHORT: "הסיסמה קצרה מדי.",
  PASSWORD_TOO_LONG: "הסיסמה ארוכה מדי.",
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
    return { error: "אין חיבור לשרת. נסו שוב." };
  }
}
