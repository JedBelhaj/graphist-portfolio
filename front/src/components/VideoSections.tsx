"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Play } from "lucide-react";
import { ACCENT, FONT_DISPLAY } from "@/lib/brand";
import type { VideoSection, VideoTile } from "@/lib/cms";
import Lightbox from "./Lightbox";
import TileMedia from "./TileMedia";
import Reveal from "./Reveal";
import VideoStylePanel, { useVideoStyle, type VideoStyle } from "./VideoStylePanel";

/* TEST BRANCH ONLY: the look follows the style picked in VideoStylePanel.
   "current" spacing, "vertical" shape and "contained" width are the live
   look. Class names are written out in full so Tailwind finds them. */
const GRID_GAP: Record<VideoStyle["gap"], string> = {
  current: "gap-3 sm:gap-4 lg:gap-5",
  tight: "gap-1.5",
  airy: "gap-5 sm:gap-8 lg:gap-10",
  none: "gap-0",
};
const COLUMN_GAP: Record<VideoStyle["gap"], string> = {
  current: "lg:gap-5",
  tight: "lg:gap-1.5",
  airy: "lg:gap-10",
  none: "lg:gap-0",
};
/* At full width the screen edge gets the same space as between videos. */
const FULL_PAD: Record<VideoStyle["gap"], string> = {
  current: "px-3 sm:px-4 lg:px-5",
  tight: "px-1.5",
  airy: "px-5 sm:px-8 lg:px-10",
  none: "px-0",
};
const CORNERS: Record<VideoStyle["gap"], string> = {
  current: "rounded-2xl",
  tight: "rounded-lg",
  airy: "rounded-2xl",
  none: "rounded-none",
};
/* Centred, up to the width set by the panel's slider. */
const CONTAINED = "mx-auto px-5 sm:px-8";

/* The Videography page's categories (Restaurants, Medical…): a hairline
   carrying the number and video count, the category in big type, then its
   videos across the full content width. Nothing else, so the work carries
   the page. */
export default function VideoSections({ sections }: { sections: VideoSection[] }) {
  const [style, setStyle] = useVideoStyle();
  return (
    <div className="bg-[rgb(10,11,16)] pb-10 lg:pb-12">
      {sections.map((s, i) => (
        <Section key={s.key} s={s} n={i + 1} style={style} />
      ))}
      <VideoStylePanel style={style} onChange={setStyle} />
    </div>
  );
}

/* The category's heading follows the panel's container width; at "full"
   width only its videos spread to the screen's edges. */
function Section({ s, n, style }: { s: VideoSection; n: number; style: VideoStyle }) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section aria-labelledby={`category-${n}`} className="py-10 lg:py-8">
      <Reveal>
        <div className={CONTAINED} style={{ maxWidth: style.max }}>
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
        </div>
      </Reveal>
      <Reveal delay={120}>
        <div
          className={`mt-10 lg:mt-8 ${style.width === "full" ? FULL_PAD[style.gap] : CONTAINED}`}
          style={style.width === "full" ? undefined : { maxWidth: style.max }}
        >
          <Videos videos={s.videos} open={setOpen} style={style} />
        </div>
      </Reveal>
      <Lightbox items={s.videos} index={open} onIndex={setOpen} />
    </section>
  );
}

/* ---------- The videos ---------- */

/* One video. With the "vertical" shape it's always a 9:16 tile: a landscape
   video is cropped to its middle here, and plays whole in the lightbox
   (which still goes by `tall`). With "original", landscape is 16:9 and
   vertical 9:16, never cropped to the other.
   The title slides up on hover (always shown on touch screens, which have no
   hover), and a play badge marks anything with a clip or a film link. */
function Tile({ v, onOpen, style, fill = false }: { v: VideoTile; onOpen: () => void; style: VideoStyle; fill?: boolean }) {
  const tall = style.ratio === "vertical" || v.tall;
  /* In MixedGrid the grid cell sets the size; the tile just fills it. */
  const shape = fill ? "h-full" : tall ? "aspect-[9/16]" : "aspect-video";
  const isVideo = Boolean(v.stream || v.video || v.href);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={isVideo ? (v.alt ? `Play: ${v.alt}` : "Play the video") : v.alt ? `View: ${v.alt}` : "View"}
      className={`group relative block w-full cursor-pointer overflow-hidden bg-white/5 ${CORNERS[style.gap]} ${shape}`}
    >
      <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]">
        <TileMedia src={v.src} video={v.video} stream={v.stream} alt={v.alt} />
      </div>
      {v.alt && (
        <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/75 to-transparent px-4 pb-3 pt-12 text-left text-sm font-semibold text-white opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
          {v.alt}
        </span>
      )}
      {isVideo && (
        /* A tinted circle, not frosted glass: a backdrop blur over a playing
           video is redrawn every frame, on every tile. */
        <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white ring-1 ring-white/50 transition-transform duration-500 group-hover:scale-110">
          <Play size={22} fill="currentColor" className="ml-1" />
        </span>
      )}
    </button>
  );
}

/* The column count follows what the category holds: verticals sit up to
   four abreast (six at full width), landscape films two (three), and a mix
   splits into three (four). With the "vertical" shape every tile counts as
   vertical. A lone vertical is held to a phone-ish width rather than
   filling the row. */
function Videos({ videos, open, style }: { videos: VideoTile[]; open: (i: number) => void; style: VideoStyle }) {
  /* Only sections that mix both shapes; one shape alone already lines up at
     its true ratio, so it keeps the "Original" layout, uncropped. */
  const mixed = videos.some((v) => v.tall) && videos.some((v) => !v.tall);
  if (style.ratio === "grid" && mixed) return <MixedGrid videos={videos} open={open} style={style} />;
  const full = style.width === "full";
  const isTall = (v: VideoTile) => style.ratio === "vertical" || v.tall;
  const tall = videos.filter(isTall).length;
  const cols =
    tall === videos.length
      ? Math.min(full ? 6 : 4, videos.length)
      : tall === 0
        ? Math.min(full ? 3 : 2, videos.length)
        : full
          ? 4
          : 3;

  return (
    <div className={tall === 1 && videos.length === 1 ? "max-w-xs" : ""}>
      <Columns
        cols={cols}
        gap={style.gap}
        pieces={videos.map((v, i) => ({
          node: <Tile v={v} onOpen={() => open(i)} style={style} />,
          tall: isTall(v),
          h: isTall(v) ? 16 / 9 : 9 / 16,
        }))}
      />
    </div>
  );
}

/* Masonry for mixed landscape and vertical tiles. Desktop: `cols` columns,
   each tile going to whichever is shortest so the bottoms stay close. Below
   lg the columns dissolve (display: contents) into a two-up grid where
   landscape tiles take the full width; the `order` style keeps that grid in
   the original order.

   On desktop a vertical tile is never taller than the screen, less room for
   the header. The cap goes on the whole row, not on each tile: the row is
   held to `cols` columns of (screen height - 9rem) × 9/16 plus the gaps
   between them, and centred. Every tile then fills its column, so the space
   between columns is the same as between rows. (Capping each tile and
   centring it in a wider column added the leftover width to the gaps
   across, but not down.) Rows with no vertical tile aren't capped. */
type Piece = { node: ReactNode; tall: boolean; h: number };

/* The desktop gaps of GRID_GAP / COLUMN_GAP, in px, for the row cap. */
const GAP_PX: Record<VideoStyle["gap"], number> = { current: 20, tight: 6, airy: 40, none: 0 };

function Columns({ pieces, cols, gap }: { pieces: Piece[]; cols: number; gap: VideoStyle["gap"] }) {
  const heights = Array<number>(cols).fill(0);
  const buckets: number[][] = Array.from({ length: cols }, () => []);
  pieces.forEach((p, i) => {
    const c = heights.indexOf(Math.min(...heights));
    buckets[c].push(i);
    heights[c] += p.h + 0.06; // the gap, as a share of column width
  });

  const rowMax = pieces.some((p) => p.tall)
    ? `calc(${cols} * (100svh - 9rem) * 9 / 16 + ${(cols - 1) * GAP_PX[gap]}px)`
    : "none";

  return (
    <div
      className={`grid grid-flow-dense grid-cols-2 lg:mx-auto lg:flex lg:max-w-(--row-max) lg:items-start ${GRID_GAP[gap]}`}
      style={{ "--row-max": rowMax } as CSSProperties}
    >
      {buckets.map((b, c) => (
        <div key={c} className={`contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col ${COLUMN_GAP[gap]}`}>
          {b.map((i) => (
            <div key={i} style={{ order: i }} className={pieces[i].tall ? "" : "col-span-2"}>
              {pieces[i].node}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* "Original grid": on desktop, a grid of square cells, four across like
   the all-vertical sections (more on wide settings, so a cell stays about
   280px). A vertical video takes 1 cell across and 2 down; a horizontal
   takes 2 across and 1 down. So a horizontal is as wide as two verticals
   (as in a horizontal-only section) and a vertical as tall as two
   horizontals, and the two interlock.

   Square cells put both shapes the same small step from their real ratio
   (1:2 against 9:16, 2:1 against 16:9): each loses ~11%, verticals at the
   sides, horizontals top and bottom. grid-flow-dense lets a later video
   move up into a gap one couldn't fit in, so the order shifts a little to
   fill the rows.

   The row height is a column's width, worked out from the grid's own width
   (cqw, as the wrapper is a size container): (width - gaps) / cols.
   Phones keep the two-up grid, with horizontal videos the full width. */
const CELL_PX = 280;
const GRID_COLS: Record<number, string> = {
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
  6: "lg:grid-cols-6",
  7: "lg:grid-cols-7",
};

function MixedGrid({ videos, open, style }: { videos: VideoTile[]; open: (i: number) => void; style: VideoStyle }) {
  /* At full width the screen sets the width, so assume a wide one. */
  const cols =
    style.width === "full" ? 6 : Math.min(7, Math.max(4, Math.round((style.max - 64) / CELL_PX)));
  const g = GAP_PX[style.gap];
  const row = `calc((100cqw - ${(cols - 1) * g}px) / ${cols})`;

  return (
    <div className="@container">
      <div
        className={`grid grid-flow-dense grid-cols-2 lg:auto-rows-(--row) ${GRID_COLS[cols]} ${GRID_GAP[style.gap]}`}
        style={{ "--row": row } as CSSProperties}
      >
        {videos.map((v, i) => (
          <div
            key={i}
            className={
              v.tall
                ? "aspect-[9/16] lg:row-span-2 lg:aspect-auto"
                : "col-span-2 aspect-video lg:aspect-auto"
            }
          >
            <Tile v={v} onOpen={() => open(i)} style={style} fill />
          </div>
        ))}
      </div>
    </div>
  );
}
