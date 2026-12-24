"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { muxFilm, muxStill } from "@/lib/mux";
import { useStream } from "@/lib/useStream";

/* Same frosted round button as the Lightbox's player. */
const BUTTON =
  "flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-black/35 text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-black/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/* The home page's About teaser film, playing in place in a 9:16 frame.

   It plays silently on a loop while at least a quarter of it is on screen,
   like a social feed, and pauses once scrolled away. "Sound on" (or a tap on
   the picture) turns the sound on, and the first time also starts the film
   over, so the intro is heard from its first word. The pause button stops
   it for good, until play is pressed.

   Under reduced motion nothing starts by itself: the still shows with a play
   button, and pressing it plays with sound.

   No keyboard shortcuts, unlike the Lightbox's player: on a page, Space has
   to keep scrolling. `stream` is a Mux playback ID. */
export default function IntroVideo({ stream, label }: { stream: string; label: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  /* Sound has been turned on at least once. */
  const [heard, setHeard] = useState(false);
  /* null until the visitor presses play or pause; until then it plays
     whenever it's on screen (unless reduced motion is on). */
  const [wanted, setWanted] = useState<boolean | null>(null);
  /* The browser refused to start it silently (iPhone low power mode). */
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const frame = frameRef.current;
    if (!frame) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(frame);
    return () => io.disconnect();
  }, []);

  const { failed, retry } = useStream(videoRef, muxFilm(stream));

  /* Set on the element directly: React doesn't keep `muted` in sync after the
     first render. */
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  const shouldPlay = inView && (wanted ?? !reduced);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    /* Also on canplay: the stream may attach after it comes into view.
       play() rejects if the browser blocks autoplay (iPhone low power mode);
       the still stays and the play button shows. */
    const sync = () =>
      shouldPlay
        ? v.play().catch((e: DOMException) => e.name === "NotAllowedError" && setBlocked(true))
        : v.pause();
    sync();
    v.addEventListener("canplay", sync);
    return () => v.removeEventListener("canplay", sync);
  }, [shouldPlay]);

  /* Played straight from the click, not from an effect after it: iPhones
     only allow sound when play() runs inside the tap itself. */
  const playNow = (withSound: boolean) => {
    const v = videoRef.current;
    if (!v) return;
    if (withSound) {
      if (!heard) v.currentTime = 0;
      v.muted = false;
      setMuted(false);
      setHeard(true);
    }
    setWanted(true);
    v.play().catch(() => {});
  };

  const togglePlay = () => {
    if (playing) {
      setWanted(false);
      videoRef.current?.pause();
    } else {
      /* Pressing play under reduced motion is the first start: with sound. */
      playNow(reduced && !heard);
    }
  };

  const toggleSound = () => {
    if (muted) playNow(true);
    else setMuted(true);
  };

  return (
    <div
      ref={frameRef}
      className="relative aspect-[9/16] w-full overflow-hidden rounded-[28px] bg-neutral-900 shadow-[0_24px_60px_-20px_rgba(22,28,39,0.45)]"
    >
      <video
        ref={videoRef}
        poster={muxStill(stream, 680)}
        aria-label={label}
        muted
        loop
        playsInline
        preload="metadata"
        onClick={toggleSound}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full cursor-pointer object-cover"
      />

      {/* Paused, or not going to start by itself: a big play button in the
          middle. Not while it's about to autoplay, so it doesn't flash up
          during the first load. */}
      {!playing && !failed && (wanted !== null || reduced || blocked) && (
        <button
          type="button"
          aria-label="Play"
          onClick={togglePlay}
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white ring-1 ring-white/40 backdrop-blur-md transition-transform duration-300 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Play size={26} fill="currentColor" className="ml-1" />
        </button>
      )}

      {!failed && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/55 to-transparent p-3 pt-12 sm:p-4 sm:pt-14">
          <button
            type="button"
            aria-label={muted ? "Turn sound on" : "Mute"}
            onClick={toggleSound}
            className={`${BUTTON} ${muted && !heard ? "px-4 text-sm font-medium" : "w-10"}`}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            {muted && !heard && <span>Sound on</span>}
          </button>
          {playing && (
            <button type="button" aria-label="Pause" onClick={togglePlay} className={`${BUTTON} w-10`}>
              <Pause size={16} fill="currentColor" />
            </button>
          )}
        </div>
      )}

      {/* Every restart failed (a dead connection, usually). */}
      {failed && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 px-6 text-center text-sm text-white"
        >
          <p>This video didn&apos;t load. Check your connection and try again.</p>
          <button
            type="button"
            onClick={retry}
            className="rounded-full bg-white/15 px-5 py-2 font-semibold ring-1 ring-white/30 transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
