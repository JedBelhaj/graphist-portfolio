"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { ACCENT, FONT_DISPLAY } from "@/lib/brand";
import type { VideoSection, VideoTile } from "@/lib/cms";
import Lightbox from "./Lightbox";
import TileMedia from "./TileMedia";
import Reveal from "./Reveal";

/* The Videography page's categories (Restaurants, Medical…): a hairline
   carrying the number and video count, the category in big type, then its
   videos across the full content width. Nothing else, so the work carries
   the page. */
export default function VideoSections({ sections }: { sections: VideoSection[] }) {
  return (
    <div className="bg-[rgb(10,11,16)] pb-10 lg:pb-12">
      {sections.map((s, i) => (
        <Section key={s.key} s={s} n={i + 1} />
      ))}
    </div>
  );
}

function Section({ s, n }: { s: VideoSection; n: number }) {
  const [open, setOpen] = useState<number | null>(null);
  const rows = arrange(s.videos);

  return (
    <section aria-labelledby={`category-${n}`} className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8 lg:py-8">
      <Reveal>
        <div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.22em] text-white/45">
          <span className="tabular-nums" style={{ color: ACCENT }}>
            {String(n).padStart(2, "0")}
          </span>
          <span aria-hidden className="h-px flex-1 bg-white/15" />
          <span>
            {s.videos.length} {s.videos.length === 1 ? "video" : "videos"}
          </span>
        </div>
        <h2
          id={`category-${n}`}
          className="mt-5 text-[44px] font-semibold leading-[0.95] tracking-[-0.04em] text-white sm:text-7xl lg:text-[80px]"
          style={{ fontFamily: FONT_DISPLAY }}
        >
          {s.title}
        </h2>
      </Reveal>
      <Reveal delay={120}>
        <div className="mt-10 lg:mt-8">
          <Videos rows={rows} open={setOpen} />
        </div>
      </Reveal>
      {/* In the order shown, so next/previous follow the wall. */}
      <Lightbox items={rows.flatMap((row) => row.videos)} index={open} onIndex={setOpen} />
    </section>
  );
}

/* ---------- The videos ---------- */

/* One video at its own shape: vertical 9:16, landscape 16:9, never cropped
   to the other. Tiles sit 6px apart with slightly rounded corners, so a
   category reads as one wall of work.
   The title slides up on hover (always shown on touch screens, which have no
   hover), and a play badge marks anything with a clip or a film link. On a
   tile under 180px wide (four abreast on a phone) the badge shrinks and the
   title is left to the lightbox. */
function Tile({ v, onOpen }: { v: VideoTile; onOpen: () => void }) {
  const isVideo = Boolean(v.stream || v.video || v.href);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={isVideo ? (v.alt ? `Play: ${v.alt}` : "Play the video") : v.alt ? `View: ${v.alt}` : "View"}
      className={`group @container relative block w-full cursor-pointer overflow-hidden rounded-lg bg-white/5 ${v.tall ? "aspect-[9/16]" : "aspect-video"}`}
    >
      <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]">
        <TileMedia src={v.src} video={v.video} stream={v.stream} alt={v.alt} />
      </div>
      {v.alt && (
        <span className="pointer-events-none absolute hidden @min-[180px]:block inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/75 to-transparent px-4 pb-3 pt-12 text-left text-sm font-semibold text-white opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
          {v.alt}
        </span>
      )}
      {isVideo && (
        /* A tinted circle, not frosted glass: a backdrop blur over a playing
           video is redrawn every frame, on every tile. */
        <span className="absolute left-1/2 top-1/2 flex h-8 w-8 @min-[180px]:h-14 @min-[180px]:w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white ring-1 ring-white/50 transition-transform duration-500 group-hover:scale-110">
          <Play fill="currentColor" className="ml-0.5 h-3.5 w-3.5 @min-[180px]:ml-1 @min-[180px]:h-[22px] @min-[180px]:w-[22px]" />
        </span>
      )}
    </button>
  );
}

/* The only rows a category is built from, in the order they take turns:
     left   a vertical, then two landscapes stacked beside it
     right  the same, mirrored
     four   four verticals
     two    two landscapes
   Same on every screen size. */
type RowKind = "left" | "right" | "four" | "two";
type Row = { kind: RowKind; videos: VideoTile[] };

/* Sorts a category's videos into rows. Verticals and landscapes each keep
   their studio order. `mixed` (the number of left/right rows) is whatever
   leaves the fewest empty places in the rows of four, and the most mixed rows
   if that's a tie. Videos that can't fill a row (an odd landscape, say) go
   last, at their normal size with the rest of the row left empty. */
function arrange(videos: VideoTile[]): Row[] {
  const tall = videos.filter((v) => v.tall);
  const wide = videos.filter((v) => !v.tall);

  const emptyPlaces = (m: number) => (4 - ((tall.length - m) % 4)) % 4;
  let mixed = 0;
  for (let m = 1; m <= Math.min(tall.length, Math.floor(wide.length / 2)); m++) {
    if (emptyPlaces(m) <= emptyPlaces(mixed)) mixed = m;
  }

  let fours = Math.floor((tall.length - mixed) / 4);
  let twos = Math.floor((wide.length - mixed * 2) / 2);
  const rows: Row[] = [];
  let left = true;
  const addMixed = () => {
    if (mixed === 0) return;
    mixed--;
    const [v] = tall.splice(0, 1);
    const pair = wide.splice(0, 2);
    rows.push(left ? { kind: "left", videos: [v, ...pair] } : { kind: "right", videos: [...pair, v] });
    left = !left;
  };
  while (mixed + fours + twos > 0) {
    addMixed();
    addMixed();
    if (fours > 0) {
      fours--;
      rows.push({ kind: "four", videos: tall.splice(0, 4) });
    }
    if (twos > 0) {
      twos--;
      rows.push({ kind: "two", videos: wide.splice(0, 2) });
    }
  }
  if (tall.length > 0) rows.push({ kind: "four", videos: tall });
  if (wide.length > 0) rows.push({ kind: "two", videos: wide });
  return rows;
}

/* In a mixed row the vertical is exactly as tall as the two landscapes plus
   the 6px between them, with nothing cropped. For a vertical x wide and
   landscapes y wide: 16x/9 = 2(9y/16) + 6, so x = 81y/128 + 3.375px. */
const ROW_CLASS: Record<RowKind, string> = {
  left: "grid-cols-[calc((100%-9.375px)*81/209+3.375px)_minmax(0,1fr)]",
  right: "grid-cols-[minmax(0,1fr)_calc((100%-9.375px)*81/209+3.375px)]",
  four: "grid-cols-4",
  two: "grid-cols-2",
};

/* On desktop a mixed row is never taller than the screen, less room for the
   header. Its height is 81/209 × 16/9 of its width, so the cap is on the
   width, and on the whole category so all its rows stay flush. */
function Videos({ rows, open }: { rows: Row[]; open: (i: number) => void }) {
  const hasMixed = rows.some((r) => r.kind === "left" || r.kind === "right");
  const starts = rows.map((_, r) => rows.slice(0, r).reduce((n, row) => n + row.videos.length, 0));
  return (
    <div
      className={`flex flex-col gap-1.5 ${hasMixed ? "lg:mx-auto lg:max-w-[calc((100svh-9rem)*9/16*209/81)]" : ""}`}
    >
      {rows.map((row, r) => (
        <div key={r} className={`grid items-start gap-1.5 ${ROW_CLASS[row.kind]}`}>
          {row.videos.map((v, i) => (
            <div key={i} className={mixedPlace(row.kind, i)}>
              <Tile v={v} onOpen={() => open(starts[r] + i)} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* Where a mixed row's tile goes: the vertical spans both lines. */
function mixedPlace(kind: RowKind, i: number) {
  if (kind === "left") return ["row-span-2", "col-start-2", "col-start-2"][i];
  if (kind === "right") return ["col-start-1 row-start-1", "col-start-1 row-start-2", "col-start-2 row-start-1 row-span-2"][i];
  return "";
}
