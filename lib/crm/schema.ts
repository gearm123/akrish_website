/** A small validator: one definition gives both the runtime check and the type. */
export type Issue = { path: string; code: string };

export class ValidationError extends Error {
  constructor(readonly issues: Issue[]) {
    super(`Invalid data: ${issues.map((i) => `${i.path || "value"} (${i.code})`).join(", ")}`);
    this.name = "ValidationError";
  }
}

export type Schema<T> = (value: unknown, path: string) => T;
export type Infer<S> = S extends Schema<infer T> ? T : never;

const fail = (path: string, code: string): never => {
  throw new ValidationError([{ path, code }]);
};
const join = (path: string, key: string | number) => (path ? `${path}.${key}` : String(key));

export const parse = <T>(schema: Schema<T>, value: unknown): T => schema(value, "");

export function text({ min = 1, max = 200, pattern }: { min?: number; max?: number; pattern?: RegExp } = {}): Schema<string> {
  return (value, path) => {
    if (typeof value !== "string") return fail(path, value === undefined ? "required" : "type");
    const trimmed = value.trim();
    if (trimmed.length < min) return fail(path, "too-short");
    if (trimmed.length > max) return fail(path, "too-long");
    return pattern && !pattern.test(trimmed) ? fail(path, "format") : trimmed;
  };
}

export function num({ min = 0, max = Number.MAX_SAFE_INTEGER, int = false } = {}): Schema<number> {
  return (value, path) => {
    if (typeof value !== "number" || !Number.isFinite(value)) return fail(path, "type");
    if (value < min || value > max || (int && !Number.isInteger(value))) return fail(path, "range");
    return value;
  };
}

export const literal =
  <const T extends string | number | boolean>(expected: T): Schema<T> =>
  (value, path) =>
    value === expected ? expected : fail(path, "required");

export const oneOf =
  <const T extends string>(values: readonly T[]): Schema<T> =>
  (value, path) =>
    values.includes(value as T) ? (value as T) : fail(path, "choice");

export const bool: Schema<boolean> = (value, path) => (typeof value === "boolean" ? value : fail(path, "type"));

type Optional<T> = Schema<T | undefined> & { optional: true };

/** Missing, null and "" all count as not given. */
export function optional<T>(schema: Schema<T>): Optional<T> {
  const check = (value: unknown, path: string) => (value === undefined || value === null || value === "" ? undefined : schema(value, path));
  return Object.assign(check, { optional: true as const });
}

export function list<T>(item: Schema<T>, { min = 0, max = 1000 } = {}): Schema<T[]> {
  return (value, path) => {
    if (!Array.isArray(value)) return fail(path, "type");
    if (value.length < min) return fail(path, "too-few");
    if (value.length > max) return fail(path, "too-many");
    return value.map((entry, i) => item(entry, join(path, i)));
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export const textRecord: Schema<Record<string, string>> = (value, path) =>
  isRecord(value) && Object.values(value).every((v) => typeof v === "string") ? (value as Record<string, string>) : fail(path, "type");

type Shape = Record<string, Schema<unknown>>;
type OptionalKeys<S extends Shape> = { [K in keyof S]: S[K] extends { optional: true } ? K : never }[keyof S];
type Output<S extends Shape> = { [K in Exclude<keyof S, OptionalKeys<S>>]: Infer<S[K]> } & { [K in OptionalKeys<S>]?: Infer<S[K]> };
type Flat<T> = { [K in keyof T]: T[K] } & {};

/** Unknown keys are dropped. Every bad field is reported, not just the first. */
export function object<S extends Shape>(shape: S): Schema<Flat<Output<S>>> {
  return (value, path) => {
    if (!isRecord(value)) return fail(path, value === undefined ? "required" : "type");
    const out: Record<string, unknown> = {};
    const issues: Issue[] = [];
    for (const [key, schema] of Object.entries(shape)) {
      try {
        const result = schema(value[key], join(path, key));
        if (result !== undefined) out[key] = result;
      } catch (error) {
        if (!(error instanceof ValidationError)) throw error;
        issues.push(...error.issues);
      }
    }
    if (issues.length) throw new ValidationError(issues);
    return out as Flat<Output<S>>;
  };
}

/** A rule across fields, checked once the fields themselves are valid. */
export const refine =
  <T>(schema: Schema<T>, rule: (value: T) => Issue | undefined): Schema<T> =>
  (value, path) => {
    const result = schema(value, path);
    const issue = rule(result);
    if (issue) throw new ValidationError([{ path: join(path, issue.path), code: issue.code }]);
    return result;
  };
