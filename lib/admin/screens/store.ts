/** The content rows a screen is built from, and the two kinds of thing it can change. */
import "server-only";
import type { PoolClient } from "pg";
import { tableNames, tables, type Row, type Rows, type TableName } from "../../content/tables";
import { insert, Invalid, remove, select, update, type Part } from "../changes";
import type { Block, Field, FieldSpec, Item, List } from "../screen-types";

export async function readAll(client: PoolClient): Promise<Rows> {
  const rows = {} as Rows;
  for (const name of tableNames) rows[name] = await select(client, name);
  return rows;
}

/** Writes one field back, naming first the rows it may touch, for undo. */
export type Writer = { label: string; parts: (value: string) => Part[]; write: (client: PoolClient, value: string) => Promise<void> };
export type ListWriter = { parts: Part[]; write: (client: PoolClient, items: Item[]) => Promise<void> };

export const text = (row: Row | undefined, column: string) => (row?.[column] as string | null) ?? "";

export class Builder {
  blocks: Block[] = [];
  fields = new Map<string, Writer>();
  lists = new Map<string, ListWriter>();

  constructor(readonly rows: Rows) {}

  block(id: string, title: string, about?: string): Block {
    const block = { id, title, about, fields: [] as Field[] };
    this.blocks.push(block);
    return block;
  }

  find(table: TableName, where: Row): Row | undefined {
    return this.rows[table].find((row) => Object.entries(where).every(([column, value]) => row[column] === value));
  }

  field(block: Block, spec: Omit<Field, "value" | "id"> & { id?: string }, value: string, writer: Writer) {
    const id = spec.id ?? `${block.id}.${spec.name}`;
    block.fields!.push({ ...spec, id, value });
    this.fields.set(id, writer);
  }

  /**
   * One column of one row. Without the row, `create` is what a new one starts from.
   * `need`: may not be left empty, and keeps its {placeholders}.
   */
  cell(block: Block, table: TableName, key: Row, column: string, spec: FieldSpec, options: { create?: () => Row; need?: boolean; empty?: null | "" } = {}) {
    const row = this.find(table, key);
    const value = text(row, column);
    this.field(block, { ...spec, id: `${table}:${Object.values(key).join(":")}:${column}` }, value, {
      label: spec.label,
      parts: () => [{ table, where: key }],
      write: async (client, next) => {
        if (options.need) {
          if (!next.trim()) throw new Invalid({ [`${table}:${Object.values(key).join(":")}:${column}`]: `${spec.label}: אי אפשר להשאיר ריק` });
          const missing = (value.match(/\{\w+\}/g) ?? []).filter((mark) => !next.includes(mark));
          if (missing.length) throw new Invalid({ [`${table}:${Object.values(key).join(":")}:${column}`]: `${spec.label}: צריך להשאיר את ${missing.join(" ")}, במקומם האתר כותב שם או מספר` });
        }
        const stored = next === "" && options.empty === null ? null : next;
        if ((await select(client, table, key)).length) await update(client, table, key, { [column]: stored });
        else if (next && options.create) await insert(client, table, { ...options.create(), ...key, [column]: stored });
      },
    });
  }

  /** Both languages of a column pair `<name>_he` and `<name>_en`. */
  both(block: Block, table: TableName, key: Row, name: string, label: string, spec: Partial<FieldSpec> = {}, options: Parameters<Builder["cell"]>[5] = {}) {
    this.cell(block, table, key, `${name}_he`, { ...spec, name: `${name}_he`, label: `${label} בעברית` }, options);
    this.cell(block, table, key, `${name}_en`, { ...spec, name: `${name}_en`, label: `${label} באנגלית`, ltr: true }, options);
  }

  /** A wording of the site, from ui_texts. */
  ui(block: Block, key: string, label: string, spec: Partial<FieldSpec> = {}) {
    if (this.find("ui_texts", { key })) this.both(block, "ui_texts", { key }, "text", label, spec, { need: true });
  }

  /**
   * A list kept as the rows of a table that match `where`, rewritten whole. `row` turns a line into
   * its row, given the old one; the line's place becomes its order.
   */
  list(block: Block, table: TableName, where: Row, list: Omit<List, "items">, items: Item[], row: (item: Item, at: number, old: Row | undefined, all: Item[]) => Row | Promise<Row>, idOf: (row: Row) => string) {
    block.list = { ...list, items };
    this.lists.set(list.id, {
      parts: [{ table, where }],
      write: async (client, next) => {
        const old = new Map((await select(client, table, where)).map((r) => [idOf(r), r]));
        const written: Row[] = [];
        for (const [at, item] of next.entries()) {
          written.push({ ...(await row(item, at, old.get(item.id), next)), sort_order: (at + 1) * 10, visible: list.hideable ? item.visible : (old.get(item.id)?.visible ?? true) });
        }
        const keys = written.map((r) => tables[table].key.map((k) => String(r[k])).join("|"));
        if (new Set(keys).size !== keys.length) throw new Invalid({ [list.id]: "אותו פריט מופיע פעמיים ברשימה" });
        await remove(client, table, where);
        for (const r of written) await insert(client, table, r);
      },
    });
  }
}

/** A line's value that may not be left empty. */
export function filled(item: Item, name: string, list: string, label: string, at: number): string {
  const value = item.values[name]?.trim() ?? "";
  if (!value) throw new Invalid({ [list]: `${label}: חסר בשורה ${at + 1}` });
  return value;
}
export const paragraphs = (value: string | undefined) => (value ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
