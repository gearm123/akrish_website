/** The installation guides and their video, on the home page and /installation. */
import { getDictionary } from "./i18n";
import { getGuideVideo, getStepVideo } from "./media";
import { placeholderFor } from "./seo";
import { tempImage } from "./temp";
import type { Lang } from "./types";

export function getGuides(lang: Lang) {
  const t = getDictionary(lang);
  const guides = t.guides.items.map((title, i) => ({
    title,
    steps: t.guides.steps[i],
    image: tempImage(`guide-${i + 1}`) ?? placeholderFor("/images/guide.jpg"),
    // The kit's own instructions cover fitting only, the first three.
    note: i < 3 ? t.guides.note : undefined,
    video: getStepVideo(i, lang),
  }));
  const guideVideo = getGuideVideo(lang);
  // Its cover is a photo of our choosing: nothing is fetched from YouTube before a click.
  const video = guideVideo ? { ...guideVideo, image: tempImage("guide-6") ?? placeholderFor("/images/guide.jpg") } : undefined;
  return { guides, video };
}
