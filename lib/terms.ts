/** Server only. The version follows the text, so editing the terms always changes it. */
import { createHash } from "node:crypto";
import { terms } from "@/data/terms";

export const termsVersion = createHash("sha256").update(JSON.stringify(terms)).digest("hex").slice(0, 12);
