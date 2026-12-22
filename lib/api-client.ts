/** Calls to our own /api routes. The browser never talks to the CRM's API. */
export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => undefined);
  if (!response.ok || !data) throw new ApiError(data?.error?.code ?? "unavailable");
  return data as T;
}
