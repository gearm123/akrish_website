/**
 * The local database: the one `netlify dev` uses, without the Netlify CLI or a login. Kept in
 * .content/db, migrated on start, and running until stopped. Never connects to production.
 */
import { mkdirSync } from "node:fs";
import { NetlifyDB } from "@netlify/database-dev";

mkdirSync(".content/db", { recursive: true });
const db = new NetlifyDB({ directory: ".content/db", port: Number(process.env.CONTENT_DB_PORT || 5433), logger: () => {} });
const url = await db.start();
const applied = await db.applyMigrations("netlify/database/migrations");
console.log(`${applied.length} migrations applied.\nAdd to .env.local:\nNETLIFY_DB_URL=${url}`);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => db.stop().then(() => process.exit(0)));
