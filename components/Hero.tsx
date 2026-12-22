import type { Dictionary } from "@/dictionaries/he";
import { homeMedia } from "@/lib/home";
import { HeroSlides } from "./HeroSlides";

/** The picture fills the hero; the text sits on it, in the bottom start corner. */
export function Hero({ t }: { t: Dictionary }) {
  return (
    <section data-hero className="relative isolate -mt-(--header-h) flex h-[70svh] min-h-[28rem] items-end text-white md:h-[clamp(30rem,calc(73svh_-_4.75rem),45rem)] md:min-h-0">
      <div className="absolute inset-0 overflow-hidden">
        <HeroSlides slides={homeMedia.hero} alt={t.hero.slideAlt} labels={t.media} />
        {/* White header text needs 4.5:1 even over a white sky: at least 55% black behind it. */}
        <div
          className="absolute inset-x-0 top-0 -z-10 h-[calc(var(--header-h)+3rem)]"
          style={{ background: "linear-gradient(to bottom, rgb(0 0 0 / 0.6), rgb(0 0 0 / 0.55) var(--header-h), transparent)" }}
        />
        {/* The same for the text: 55% behind the small lines, 45% behind the large headline. */}
        <div
          className="absolute inset-0 -z-10"
          style={{ background: "linear-gradient(to top, rgb(0 0 0 / 0.75), rgb(0 0 0 / 0.58) 30%, rgb(0 0 0 / 0.45) 50%, transparent 78%)" }}
        />
      </div>
      <div className="wrap relative pb-16 md:pb-14">
        <h1 className="text-[2.75rem] md:text-5xl md:whitespace-nowrap lg:text-7xl xl:text-[5rem]">{t.hero.title}</h1>
        <p className="mt-3 text-lg md:text-xl">{t.hero.text}</p>
        <a href="#finder" className="btn mt-6">{t.hero.cta}</a>
      </div>
    </section>
  );
}
