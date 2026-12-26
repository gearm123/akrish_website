/** Server only. The version follows the text, so editing the terms always changes it. */
import { createHash } from "node:crypto";
import { content } from "./content/store";

export const termsVersion = () => createHash("sha256").update(JSON.stringify(content().terms)).digest("hex").slice(0, 12);
