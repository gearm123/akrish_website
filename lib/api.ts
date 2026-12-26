/** Shared rules for our /api routes. Errors never carry CRM details to the browser. */
import { loadContent } from "./content/store";
import { CrmError, type CrmErrorCode } from "./crm/client";
import { writesClosed } from "./crm";
import { parse, ValidationError, type Schema } from "./crm/schema";

const maxBody = 32 * 1024;

const reply = (status: number, code: string, extra = {}) => Response.json({ error: { code, ...extra } }, { status });

const statuses: Partial<Record<CrmErrorCode, number>> = { "not-found": 404, conflict: 409, invalid: 422, "rate-limited": 429, timeout: 504 };

export function failure(error: unknown) {
  if (error instanceof ValidationError) return reply(400, "invalid", { issues: error.issues });
  console.error(error);
  if (!(error instanceof CrmError)) return reply(500, "server");
  const status = statuses[error.code];
  return status ? reply(status, error.code) : reply(502, "unavailable");
}

export async function answer(work: () => Promise<unknown>) {
  try {
    return Response.json(await work(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}

/** A POST with a checked JSON body. `writes` marks calls that leave something behind in the CRM. */
export function post<T>(schema: Schema<T>, work: (input: T) => Promise<unknown>, { writes = false } = {}) {
  return async (request: Request) => {
    // Other sites cannot post here: a foreign Origin is refused, and JSON needs a preflight.
    const origin = request.headers.get("origin");
    if (origin && URL.parse(origin)?.host !== request.headers.get("host")) return reply(403, "origin");
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(415, "content-type");
    if (Number(request.headers.get("content-length")) > maxBody) return reply(413, "too-large");
    const body = await request.text();
    if (body.length > maxBody) return reply(413, "too-large");
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      return reply(400, "invalid", { issues: [{ path: "", code: "json" }] });
    }
    let input: T;
    try {
      input = parse(schema, data);
    } catch (error) {
      return failure(error);
    }
    if (writes && writesClosed()) return reply(503, "ordering-closed");
    return answer(async () => {
      await loadContent();
      return work(input);
    });
  };
}
