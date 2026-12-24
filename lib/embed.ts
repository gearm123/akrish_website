/** Turns a video page URL into the player we load after a click. */
export type Embed = {
  src: string;
  tall: boolean;
  /** TikTok's page has a fixed layout, so it is scaled as a whole and offers a link out. */
  tiktok?: { watchUrl: string };
};

export function toEmbed(value: string): Embed | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const path = url.pathname;

  if (host === "youtube.com" || host === "youtu.be") {
    const short = path.match(/^\/shorts\/([\w-]{11})\/?$/)?.[1];
    const id =
      short ??
      (host === "youtu.be"
        ? path.match(/^\/([\w-]{11})\/?$/)?.[1]
        : (path.match(/^\/embed\/([\w-]{11})\/?$/)?.[1] ?? url.searchParams.get("v")?.match(/^[\w-]{11}$/)?.[0]));
    // Where to begin, in seconds.
    const start = url.searchParams.get("start")?.match(/^\d+$/)?.[0];
    return id ? { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1${start ? `&start=${start}` : ""}`, tall: Boolean(short) } : null;
  }
  if (host === "tiktok.com") {
    const id = path.match(/^\/@[\w.-]+\/video\/(\d+)\/?$/)?.[1];
    return id ? { src: `https://www.tiktok.com/embed/v2/${id}`, tall: true, tiktok: { watchUrl: url.href } } : null;
  }
  if (host === "instagram.com") {
    const post = path.match(/^\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)\/?$/);
    return post ? { src: `https://www.instagram.com/${post[1]}/${post[2]}/embed`, tall: true } : null;
  }
  return null;
}
