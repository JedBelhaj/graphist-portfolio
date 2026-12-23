import Link from "next/link";
import { ACCENT, ACCENT_TINT, ACCENT_WASH, FONT_DISPLAY, FONT_SCRIPT, INK } from "@/lib/brand";
import { getContent } from "@/lib/cms";
import IntroVideo from "./IntroVideo";
import Reveal from "./Reveal";

/* The calm, editorial intro: one big two-tone headline, a single warm
   paragraph, one pill button, and a person on the right. Lots of air and
   nothing else competing.

   `page` is the full version that opens /about — it owns the h1, clears the
   fixed header and plays the "Meet Oussama" film in an arch running off the
   bottom edge. The home teaser uses a framed studio shot instead. */
export default async function AboutIntro({ page = false }: { page?: boolean }) {
  const { about, brand, images } = await getContent();
  const { intro } = about;
  const Heading = page ? "h1" : "h2";

  return (
    <section
      id={page ? undefined : "about"}
      className={`relative overflow-hidden bg-white px-5 sm:px-8 ${page ? "pt-24 sm:pt-28 lg:pt-40" : "py-20 lg:py-28"}`}
    >
      {/* Three grid items, so phones can stack them in their own order:
          heading, then picture, then paragraph and button (the home teaser
          moves its picture to the end with order-last). On desktop the
          heading and paragraph share the left column, one row each, and the
          picture spans both rows on the right. The heading sits at the
          bottom of its row and the paragraph at the top of its own, so the
          pair stays together, centred against the picture. */}
      <div
        className={`mx-auto grid max-w-[1180px] grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] lg:gap-x-16 lg:gap-y-0 ${
          page ? "gap-y-6 sm:gap-y-8" : ""
        }`}
      >
        {/* relative z-10: on phones the arch's tip tucks up behind the heading. */}
        <div className="relative z-10 lg:col-start-1 lg:row-start-1 lg:self-end">
          <Reveal>
            <p
              className="mb-6 text-sm font-semibold uppercase tracking-[0.22em]"
              style={{ color: ACCENT }}
            >
              {intro.eyebrow}
            </p>
          </Reveal>
          <Reveal delay={80}>
            <Heading
              className={`font-semibold leading-[1.02] tracking-[-0.03em] text-[rgb(22,28,39)] ${
                page ? "text-5xl sm:text-6xl lg:text-[80px]" : "text-4xl sm:text-5xl lg:text-[64px]"
              }`}
              style={{ fontFamily: FONT_DISPLAY }}
            >
              {intro.title}{" "}
              <span className="font-normal" style={{ fontFamily: FONT_SCRIPT, color: ACCENT }}>
                {intro.accent}
              </span>
            </Heading>
          </Reveal>
        </div>

        {page ? (
          /* Below desktop the film sits between the heading and the
             paragraph, pulled up past the grid gap so the arch's tip tucks
             16px behind the bottom of the heading.

             On desktop it's on the right, starting high: -mt-36 lifts it
             into the section's top padding, so the top of the arch runs
             behind the fixed header (transparent until the page scrolls)
             while the film itself starts ~20px below it. self-stretch runs
             the arch down to the section's bottom edge, the way a studio
             backdrop meets the floor, with the film standing at the top of it.

             The film's width is capped by the screen's height too (svh), so
             the whole 9:16 frame stays in view on laptops and phones: on
             desktop it ends ~1% above the bottom of the screen. The arch is
             the padding around it; the top padding is deep enough that the
             film's corners stay inside the arch's curve. */
          <Reveal
            delay={120}
            className="relative -mt-10 sm:-mt-12 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:-mt-36 lg:self-stretch"
          >
            <div className="relative mx-auto w-fit px-8 pb-8 pt-16 sm:pt-20 lg:h-full lg:px-10 lg:pb-10 lg:pt-24">
              <div
                className="absolute inset-0 rounded-t-[999px]"
                style={{ backgroundColor: ACCENT_WASH }}
              />
              <div className="relative w-[min(290px,48svh)] sm:w-[min(340px,48svh)] lg:w-[min(400px,45svh)]">
                <IntroVideo stream={images.aboutVideo} label={`Meet ${brand.founder}, founder of ${brand.name}`} />
              </div>
            </div>
          </Reveal>
        ) : (
          <Reveal
            delay={120}
            className="order-last mt-12 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-center"
          >
            {/* Capped two ways so the whole photo is always in view: never
                wider than 460px (on a tablet the column is the full screen),
                and never wider than 52% of the screen's height, which keeps
                the 4:5 photo at most ~65% of the screen tall on short
                laptops. Centred in its column. */}
            <div className="mx-auto w-full max-w-[min(460px,52svh)] overflow-hidden rounded-[32px]">
              <img
                src={images.studio}
                alt="On set with the Soltani Media crew"
                loading="lazy"
                className="aspect-[4/5] w-full object-cover"
              />
            </div>
          </Reveal>
        )}

        <div className={`lg:col-start-1 lg:row-start-2 lg:self-start ${page ? "pb-14 lg:pb-32" : ""}`}>
          <Reveal delay={160}>
            {/* On phones the page's grid gap already spaces it from the film. */}
            <p className={`max-w-xl text-lg leading-relaxed text-[rgb(51,51,51)] ${page ? "lg:mt-8" : "mt-8"}`}>
              {intro.body}
            </p>
          </Reveal>
          <Reveal delay={240}>
            {page ? (
              <Link
                href="/contact"
                className="mt-10 inline-block rounded-full px-10 py-4 text-lg font-medium transition-transform hover:scale-[1.03]"
                style={{ backgroundColor: ACCENT_TINT, color: INK }}
              >
                Work with us
              </Link>
            ) : (
              <Link
                href="/about"
                className="mt-10 inline-block rounded-full px-10 py-4 text-lg font-medium transition-transform hover:scale-[1.03]"
                style={{ backgroundColor: ACCENT_TINT, color: INK }}
              >
                More about us
              </Link>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
