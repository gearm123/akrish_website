/**
 * The address a picture is sent to the browser under: it changes with the file's content, so a
 * replaced file is never shown from a cache. Data keeps the plain path; this is added on display.
 */
const versions: Record<string, string> = JSON.parse(process.env.IMAGE_VERSIONS || "{}");

export const versioned = (src: string) => (versions[src] ? `${src}?v=${versions[src]}` : src);
