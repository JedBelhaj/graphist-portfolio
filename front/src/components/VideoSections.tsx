"use client";

import { useMemo, useState, type CSSProperties } from "react";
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
  const rows = useMemo(() => buildRows(s.videos), [s.videos]);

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

/* One video, filling the box its row gives it (always 9:16 or 16:9, so it is
   never cropped to the other). Tiles sit 6px apart with slightly rounded corners, so a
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
      className="group @container relative block h-full w-full cursor-pointer overflow-hidden rounded-lg bg-white/5"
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

/* Justified rows: everything in a row has the same height and the row fills
   the full width. That works when each video's share of the width is its
   aspect ratio, so a row's height is set by the sum of its ratios. Sums from
   MIN_SUM to MAX_SUM make good rows (three verticals is the lowest); below
   that they'd be too tall, above it too small. */
const V = 9 / 16;
const H = 16 / 9;
const MIN_SUM = 1.6;
const MAX_SUM = 4.7;
const MAX_PER_ROW = 4;
const GAP_PX = 6; // gap-1.5

/* justified: fills the width
   feature:   one vertical beside two stacked landscapes
   partial:   one or two verticals left over, too few to fill the width: kept
              at the height of the row above, on the left */
type Row = { kind: "justified" | "feature" | "partial"; videos: VideoTile[]; flip?: boolean };

/* What a row holds: v verticals and h landscapes. */
type Mix = { v: number; h: number; feature?: boolean };

const sumOf = (m: Mix) => m.v * V + m.h * H;

/* Fullest first, so a tie puts the row of four before the row of three. */
const MIXES: Mix[] = [];
for (let h = 0; h <= MAX_PER_ROW; h++) {
  for (let v = MAX_PER_ROW - h; v >= 0; v--) {
    const sum = sumOf({ v, h });
    if (sum >= MIN_SUM && sum <= MAX_SUM) MIXES.push({ v, h });
  }
}
const FEATURE: Mix = { v: 1, h: 2, feature: true };

/* Picks the rows for v verticals and h landscapes by trying every combination
   and keeping the cheapest. Filling the width comes first, so worst to least
   bad: a partial last row, a landscape alone on a row, one of each (two very
   big videos), the same row twice running, rows of a single format. Six
   verticals go 3 + 3, seven 4 + 3, nine 3 + 3 + 3; five can only go 4 + 1.
   A feature block may take every fourth place, starting with the second. */
function planRows(v: number, h: number): Mix[] {
  type Plan = { cost: number; mix?: Mix; next?: Plan };
  const isMixed = v > 0 && h > 0;
  const seen = new Map<string, Plan>();

  const solve = (v: number, h: number, last: Mix | null, slot: number): Plan => {
    if (v + h === 0) return { cost: 0 };
    const key = [v, h, last?.v, last?.h, last?.feature, slot].join();
    const known = seen.get(key);
    if (known) return known;

    /* A partial row takes the height of the row above, and a feature block is
       too tall for that. */
    let best: Plan =
      sumOf({ v, h }) < MIN_SUM && !last?.feature ? { cost: 1000, mix: { v, h } } : { cost: Infinity };
    for (const mix of slot === 1 ? [FEATURE, ...MIXES] : MIXES) {
      if (mix.v > v || mix.h > h) continue;
      const single = mix.v === 0 || mix.h === 0;
      const repeat = single && last?.v === mix.v && last?.h === mix.h;
      const next = solve(v - mix.v, h - mix.h, mix, (slot + 1) % 4);
      const cost =
        next.cost +
        (mix.feature ? -1 : 0) +
        (repeat ? 10 : 0) +
        (mix.v + mix.h === 1 ? 500 : 0) +
        (mix.v === 1 && mix.h === 1 ? 15 : 0) +
        (single && isMixed ? 1 : 0);
      if (cost < best.cost) best = { cost, mix, next };
    }
    seen.set(key, best);
    return best;
  };

  const rows: Mix[] = [];
  for (let p: Plan | undefined = solve(v, h, null, 0); p?.mix; p = p.next) rows.push(p.mix);
  return rows;
}

/* Every order a row's videos can sit in ("VHH", "HVH", "HHV"), symmetrical
   ones first. */
function orders({ v, h }: Mix): string[] {
  const all = (v: number, h: number): string[] =>
    v + h === 0
      ? [""]
      : [
          ...(v > 0 ? all(v - 1, h).map((o) => "V" + o) : []),
          ...(h > 0 ? all(v, h - 1).map((o) => "H" + o) : []),
        ];
  const symmetrical = (o: string) => o === [...o].reverse().join("");
  return all(v, h).sort((a, b) => Number(symmetrical(b)) - Number(symmetrical(a)));
}

/* Deals the videos into the planned rows. Verticals and landscapes each keep
   their studio order. A mix that comes up again takes its next order, so the
   vertical moves around from row to row. */
function buildRows(videos: VideoTile[]): Row[] {
  const tall = videos.filter((v) => v.tall);
  const wide = videos.filter((v) => !v.tall);
  const used = new Map<string, number>();

  return planRows(tall.length, wide.length).map((mix) => {
    const key = mix.feature ? "feature" : `${mix.v},${mix.h}`;
    const n = used.get(key) ?? 0;
    used.set(key, n + 1);
    if (mix.feature) {
      return { kind: "feature", videos: [...tall.splice(0, 1), ...wide.splice(0, 2)], flip: n % 2 === 1 };
    }
    const options = orders(mix);
    return {
      kind: sumOf(mix) < MIN_SUM ? "partial" : "justified",
      videos: [...options[n % options.length]].map((o) => (o === "V" ? tall : wide).splice(0, 1)[0]),
    };
  });
}

const ratio = (v: VideoTile) => (v.tall ? V : H);

/* A partial row's tile: its width at the height of the row above. With no row
   above, the height of four verticals. */
function partialWidth(v: VideoTile, above: Row | undefined) {
  const count = above?.videos.length ?? 4;
  const sum = above ? above.videos.reduce((n, a) => n + ratio(a), 0) : 4 * V;
  return `calc((100% - ${(count - 1) * GAP_PX}px) * ${ratio(v) / sum})`;
}

/* From sm up, the rows. Below it the rows dissolve (display: contents) into
   one two-column grid: landscapes take the full width, verticals go two per
   row, and an odd last vertical goes at the end, on the left.

   A feature block's vertical is as tall as the two landscapes plus the gap:
   with T that height, W = 9T/16 + gap + 8(T - gap)/9, which makes the vertical
   (W - gap/9) × 81/209 wide. */
function Videos({ rows, open }: { rows: Row[]; open: (i: number) => void }) {
  const all = rows.flatMap((row) => row.videos);
  const oddTall = all.filter((v) => v.tall).length % 2 === 1 ? all.findLastIndex((v) => v.tall) : -1;
  const starts = rows.map((_, r) => rows.slice(0, r).reduce((n, row) => n + row.videos.length, 0));

  return (
    <div className="grid grid-flow-dense grid-cols-2 gap-1.5 sm:flex sm:flex-col">
      {rows.map((row, r) => (
        <div key={r} className={`contents sm:gap-1.5 ${rowClass(row)}`}>
          {row.videos.map((v, i) => {
            const index = starts[r] + i;
            const style: CSSProperties = { aspectRatio: ratio(v) };
            if (row.kind === "justified") style.flex = `${ratio(v)} 1 0`;
            if (row.kind === "partial") style.flex = `0 0 ${partialWidth(v, rows[r - 1])}`;
            const phone = !v.tall
              ? "max-sm:col-span-2"
              : index === oddTall
                ? "max-sm:order-last"
                : "";
            return (
              <div key={i} style={style} className={`min-w-0 ${phone} ${row.kind === "feature" ? featurePlace(row, i) : ""}`}>
                <Tile v={v} onOpen={() => open(index)} />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function rowClass(row: Row) {
  if (row.kind !== "feature") return "sm:flex";
  return row.flip
    ? "sm:grid sm:items-start sm:grid-cols-[minmax(0,1fr)_calc((100%-6px/9)*81/209)]"
    : "sm:grid sm:items-start sm:grid-cols-[calc((100%-6px/9)*81/209)_minmax(0,1fr)]";
}

/* A feature block's videos are [vertical, landscape, landscape]. */
function featurePlace(row: Row, i: number) {
  if (i === 0) return row.flip ? "sm:col-start-2 sm:row-start-1 sm:row-span-2" : "sm:col-start-1 sm:row-start-1 sm:row-span-2";
  const col = row.flip ? "sm:col-start-1" : "sm:col-start-2";
  return `${col} ${i === 1 ? "sm:row-start-1" : "sm:row-start-2"}`;
}
