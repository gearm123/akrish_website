import type { Dictionary } from "@/dictionaries/he";
import { homeMedia } from "@/lib/home";
import { HeroSlides } from "./HeroSlides";

/**
 * The headline has its own side on desktop and sits under the picture on phones,
 * so the vehicle is never behind it and the picture needs little darkening.
 */
export function Hero({ t }: { t: Dictionary }) {
  return (
    <section
      data-hero
      className="relative isolate text-white md:-mt-(--header-h) md:flex md:h-[clamp(34rem,44vw,calc(100svh-12rem))] md:items-end"
    >
      {/* Its shape is fixed before anything loads, so nothing moves. */}
      <div className="relative aspect-[5/4] w-full overflow-hidden md:absolute md:inset-y-0 md:end-0 md:aspect-auto md:w-[62%]">
        <HeroSlides slides={homeMedia.hero} alt={t.hero.slideAlt} labels={t.media} />
        {/* White header text needs 4.5:1 even over a white sky: at least 55% black behind it. */}
        <div
          className="absolute inset-x-0 top-0 -z-10 hidden h-[calc(var(--header-h)+3rem)] md:block"
          style={{ background: "linear-gradient(to bottom, rgb(0 0 0 / 0.6), rgb(0 0 0 / 0.55) var(--header-h), transparent)" }}
        />
        {/* Soft edges into the page. */}
        <div className="absolute inset-y-0 start-0 -z-10 hidden w-24 bg-linear-to-r from-ink to-transparent md:block rtl:bg-linear-to-l" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-10 bg-gradient-to-t from-ink to-transparent" />
      </div>
      <div className="wrap relative pt-5 pb-10 md:pt-0 md:pb-16">
        <h1 className="text-4xl md:max-w-[36%] lg:text-5xl">{t.hero.title}</h1>
        <p className="mt-4 max-w-xl text-lg md:max-w-[36%] lg:text-xl">{t.hero.text}</p>
        <a href="#finder" className="btn mt-7">{t.hero.cta}</a>
      </div>
    </section>
  );
}
