import { getImageProps } from "next/image";
import { heroVideo } from "@/data/site-media";
import type { Dictionary } from "@/dictionaries/he";
import { HeroVideo } from "./HeroVideo";

/**
 * The poster is the largest paint; the video starts once the page has loaded.
 * In Hebrew the picture is mirrored, so the buggy stays clear of the headline.
 */
export function Hero({ t }: { t: Dictionary }) {
  const { desktop, mobile } = heroVideo;
  const image = (source: typeof desktop) =>
    getImageProps({ src: source.poster, alt: t.hero.imageAlt, width: source.width, height: source.height, sizes: "100vw" }).props;
  const { alt, ...poster } = image(mobile);

  return (
    <section
      data-hero
      className="relative isolate -mt-(--header-h) text-white md:flex md:h-[clamp(34rem,56.25vw,calc(100svh-9rem))] md:items-end"
    >
      {/* Its shape is fixed before anything loads, so nothing moves. */}
      <div className="relative isolate aspect-[4/5] w-full overflow-hidden md:absolute md:inset-0 md:-z-10 md:aspect-auto">
        <picture>
          <source media="(min-width: 48rem)" srcSet={image(desktop).srcSet} sizes="100vw" />
          <img
            {...poster}
            alt={alt}
            loading="eager"
            fetchPriority="high"
            className="absolute inset-0 -z-20 size-full object-cover md:object-[70%_30%] rtl:-scale-x-100"
          />
        </picture>
        <HeroVideo desktop={desktop} mobile={mobile} labels={t.media} />
        {/* Keeps white text readable over the bright sky and sand in every frame. */}
        <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/75 via-black/50 to-transparent" />
        <div className="absolute inset-0 -z-10 hidden bg-linear-to-r from-black/70 from-20% via-black/55 via-45% to-transparent to-65% md:block rtl:bg-linear-to-l" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-ink via-ink/75 to-transparent md:h-1/4 md:from-black/60 md:via-black/30" />
      </div>
      <div className="wrap relative -mt-20 pb-10 md:mt-0 md:pb-16">
        <h1 className="text-4xl md:max-w-[52%] md:text-5xl xl:text-6xl">{t.hero.title}</h1>
        <p className="mt-4 max-w-xl text-lg md:max-w-[46%] md:text-xl">{t.hero.text}</p>
        <a href="#finder" className="btn mt-7">{t.hero.cta}</a>
      </div>
    </section>
  );
}
