import { getImageProps } from "next/image";
import { heroStill } from "@/data/site-media";
import type { Dictionary } from "@/dictionaries/he";
import { homeMedia } from "@/lib/home";
import { HeroSlides } from "./HeroSlides";

/** The business's own slides once there are any, a still picture until then. */
export function Hero({ t }: { t: Dictionary }) {
  const slides = homeMedia.hero;

  return (
    <section
      data-hero
      className="relative isolate -mt-(--header-h) text-white md:flex md:h-[clamp(34rem,44vw,calc(100svh-12rem))] md:items-end"
    >
      {/* Its shape is fixed before anything loads, so nothing moves. */}
      <div className="relative isolate aspect-[4/5] w-full overflow-hidden md:absolute md:inset-0 md:-z-10 md:aspect-auto">
        {slides.length > 0 ? (
          <>
            <HeroSlides slides={slides} alt={t.hero.slideAlt} labels={t.media} />
            <div className="absolute inset-0 -z-10 bg-black/30" />
          </>
        ) : (
          <>
            <Still alt={t.hero.imageAlt} />
            <div className="absolute inset-0 -z-10 hidden bg-linear-to-r from-black/70 from-20% via-black/55 via-45% to-transparent to-65% md:block rtl:bg-linear-to-l" />
          </>
        )}
        {/* Keeps white text readable over a bright picture. */}
        <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/75 via-black/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-ink via-ink/75 to-transparent md:h-1/2 md:from-black/70 md:via-black/35" />
      </div>
      <div className="wrap relative -mt-20 pb-10 md:mt-0 md:pb-16">
        <h1 className="text-4xl md:max-w-[52%] md:text-5xl xl:text-6xl">{t.hero.title}</h1>
        <p className="mt-4 max-w-xl text-lg md:max-w-[46%] md:text-xl">{t.hero.text}</p>
        <a href="#finder" className="btn mt-7">{t.hero.cta}</a>
      </div>
    </section>
  );
}

/** In Hebrew the desert picture is mirrored, so the buggy stays clear of the headline. */
function Still({ alt }: { alt: string }) {
  const { desktop, mobile } = heroStill;
  const image = (source: typeof desktop) => getImageProps({ ...source, alt, sizes: "100vw" }).props;
  const { alt: text, ...poster } = image(mobile);

  return (
    <picture>
      <source media="(min-width: 48rem)" srcSet={image(desktop).srcSet} sizes="100vw" />
      <img
        {...poster}
        alt={text}
        loading="eager"
        fetchPriority="high"
        className="absolute inset-0 -z-20 size-full object-cover md:object-[70%_30%] rtl:-scale-x-100"
      />
    </picture>
  );
}
