"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, SlidersHorizontal, X } from "lucide-react";
import { ACCENT } from "@/lib/brand";

/* TEST BRANCH ONLY (feature/videography-styles): a floating panel that lets
   the client try layouts for the Videography page and send back the one they
   pick. Not meant for main: once they choose, the chosen look is built on
   its own and this file goes.

   The choices live in the page address (?gap=…&ratio=…&width=…&max=…), so a
   copied link opens the page in exactly that look. */

export type VideoStyle = {
  gap: "current" | "tight" | "airy" | "none";
  ratio: "vertical" | "original" | "grid";
  width: "contained" | "full";
  /* The content's maximum width in px: the videos' at "contained" width,
     and the category headings' always. */
  max: number;
};

/* The container width slider. 1180 is the rest of the site's width. */
export const MAX_RANGE = { min: 960, max: 1800, step: 20, initial: 1180 };
const clampMax = (n: number) =>
  Number.isFinite(n)
    ? Math.min(MAX_RANGE.max, Math.max(MAX_RANGE.min, Math.round(n / MAX_RANGE.step) * MAX_RANGE.step))
    : MAX_RANGE.initial;

type Key = "gap" | "ratio" | "width";
type Field<K extends Key> = { key: K; label: string; choices: { value: VideoStyle[K]; label: string }[] };

const FIELDS: [Field<"gap">, Field<"ratio">, Field<"width">] = [
  {
    key: "gap",
    label: "Spacing",
    choices: [
      { value: "current", label: "Current" },
      { value: "tight", label: "Tight" },
      { value: "airy", label: "Airy" },
      { value: "none", label: "None" },
    ],
  },
  {
    key: "ratio",
    label: "Video shape",
    choices: [
      { value: "vertical", label: "All vertical" },
      { value: "original", label: "Original" },
      { value: "grid", label: "Original grid" },
    ],
  },
  {
    key: "width",
    label: "Width",
    choices: [
      { value: "contained", label: "Contained" },
      { value: "full", label: "Full screen" },
    ],
  },
];

/* Today's live look. */
const DEFAULT: VideoStyle = { gap: "current", ratio: "vertical", width: "contained", max: MAX_RANGE.initial };

const fromAddress = (search: string): VideoStyle => {
  const q = new URLSearchParams(search);
  const pick = <K extends Key>(f: Field<K>): VideoStyle[K] =>
    f.choices.find((c) => c.value === q.get(f.key))?.value ?? DEFAULT[f.key];
  const max = q.get("max");
  return {
    gap: pick(FIELDS[0]),
    ratio: pick(FIELDS[1]),
    width: pick(FIELDS[2]),
    max: max === null ? MAX_RANGE.initial : clampMax(Number(max)),
  };
};

const labelOf = <K extends Key>(f: Field<K>, style: VideoStyle) =>
  f.choices.find((c) => c.value === style[f.key])?.label ?? "";

/* The current choice, read from the address once the page has loaded, and a
   setter that writes it back there (without a reload or a history entry). */
export function useVideoStyle() {
  const [style, setStyle] = useState<VideoStyle>(DEFAULT);

  useEffect(() => {
    setStyle(fromAddress(window.location.search));
  }, []);

  const update = (next: VideoStyle) => {
    setStyle(next);
    const url = new URL(window.location.href);
    for (const f of FIELDS) url.searchParams.set(f.key, next[f.key]);
    url.searchParams.set("max", String(next.max));
    window.history.replaceState(null, "", url);
  };

  return [style, update] as const;
}

/* Copies the text; falls back to a hidden text box for browsers that refuse
   the clipboard API. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  }
}

/* Starts open so the client notices it; the cross folds it into a small
   "Style options" button in the corner. Sits above the header (z 1000) and
   below the Lightbox (z 1100). */
export default function VideoStylePanel({
  style,
  onChange,
}: {
  style: VideoStyle;
  onChange: (s: VideoStyle) => void;
}) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    const lines = [...FIELDS.map((f) => `${f.label}: ${labelOf(f, style)}`), `Container width: ${style.max}px`];
    const ok = await copyText(["Videography style I like:", ...lines, window.location.href].join("\n"));
    setCopied(ok ? "yes" : "no");
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 2500);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-[1050] flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        style={{ backgroundColor: ACCENT }}
      >
        <SlidersHorizontal size={16} />
        Style options
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Style options"
      className="fixed bottom-4 right-4 z-[1050] w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[rgb(24,26,34)]/95 p-4 text-white shadow-[0_20px_50px_rgba(0,0,0,0.55)] ring-1 ring-white/15 backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal size={16} style={{ color: ACCENT }} />
          Try a style
        </p>
        <button
          type="button"
          aria-label="Hide style options"
          onClick={() => setOpen(false)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          <X size={16} />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {FIELDS.map((f) => (
          <div key={f.key} role="group" aria-label={f.label}>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">{f.label}</p>
            <div className="flex flex-wrap gap-1.5">
              {f.choices.map((c) => {
                const on = style[f.key] === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onChange({ ...style, [f.key]: c.value })}
                    className={`rounded-full px-3 py-1.5 text-[13px] font-medium ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                      on ? "text-white ring-transparent" : "text-white/80 ring-white/20 hover:bg-white/10"
                    }`}
                    style={on ? { backgroundColor: ACCENT } : undefined}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* At full width the videos ignore it; only the headings follow. */}
        <div>
          <label
            htmlFor="video-style-max"
            className="mb-1.5 flex items-baseline justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50"
          >
            Container width
            <span className="text-[13px] normal-case tracking-normal tabular-nums text-white">{style.max}px</span>
          </label>
          <input
            id="video-style-max"
            type="range"
            min={MAX_RANGE.min}
            max={MAX_RANGE.max}
            step={MAX_RANGE.step}
            value={style.max}
            onChange={(e) => onChange({ ...style, max: clampMax(Number(e.target.value)) })}
            className="block w-full cursor-pointer"
            style={{ accentColor: ACCENT }}
          />
          {style.width === "full" && (
            <p className="mt-1 text-xs text-white/50">At Full screen this only moves the headings.</p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={copy}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[rgb(10,11,16)] transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {copied === "yes" ? <Check size={16} /> : <Copy size={16} />}
        {copied === "yes" ? "Copied!" : copied === "no" ? "Couldn't copy, try again" : "Copy settings"}
      </button>
      <p className="mt-2 text-center text-xs text-white/50" aria-live="polite">
        {copied === "yes" ? "Now paste it in a message to us." : "Copies your choice and a link to it."}
      </p>
    </div>
  );
}
