"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { muxFilm, muxStill } from "@/lib/mux";
import { useStream } from "@/lib/useStream";

/* Same frosted round button as the Lightbox's player. */
const BUTTON =
  "flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-black/35 text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-black/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/* The home page's About teaser film, playing in place in a 9:16 frame.

   It plays on a loop, with sound, while at least a quarter of it is on
   screen, and pauses once scrolled away. Browsers only allow sound once the
   visitor has clicked, tapped or pressed a key somewhere on the page
   (scrolling doesn't count). Until then it plays silently, and the next
   click, tap or key press anywhere turns the sound on. The first time sound
   comes on after a silent stretch, the film starts over, so the intro is
   heard from its first word.

   The mute button (or a tap on the picture) mutes it, and then no tap
   elsewhere turns the sound back on; only the button does. The pause button
   stops it for good, until play is pressed.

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
  const [muted, setMuted] = useState(false);
  /* Playing silently because the browser refused sound: the next click, tap
     or key press on the page turns it on. */
  const [waiting, setWaiting] = useState(false);
  /* The visitor pressed mute. */
  const userMuted = useRef(false);
  /* The film has played with sound. */
  const heard = useRef(false);
  /* null until the visitor presses play or pause; until then it plays
     whenever it's on screen (unless reduced motion is on). */
  const [wanted, setWanted] = useState<boolean | null>(null);
  /* The browser refused to start it even silently (iPhone low power mode). */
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

  /* Sound on. Only ever called from a click, tap or key press: browsers
     allow sound only inside one, and Chrome pauses a video that's unmuted
     outside one. */
  const soundOn = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (!heard.current) v.currentTime = 0;
    heard.current = true;
    userMuted.current = false;
    v.muted = false;
    setMuted(false);
    setWaiting(false);
  }, []);

  const shouldPlay = inView && (wanted ?? !reduced);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    /* Also on canplay: the stream may attach after it comes into view.
       It tries with sound first. If the browser refuses (no click or tap on
       the page yet), it plays silently instead; if it refuses that too
       (iPhone low power mode), the still stays and the play button shows. */
    const sync = () => {
      if (!shouldPlay) return v.pause();
      if (!v.paused) return;
      v.play()
        .then(() => {
          if (!v.muted) heard.current = true;
        })
        .catch((e: DOMException) => {
          if (e.name !== "NotAllowedError") return;
          if (v.muted) return setBlocked(true);
          v.muted = true;
          setMuted(true);
          setWaiting(true);
          v.play().catch((e2: DOMException) => e2.name === "NotAllowedError" && setBlocked(true));
        });
    };
    sync();
    v.addEventListener("canplay", sync);
    return () => v.removeEventListener("canplay", sync);
  }, [shouldPlay]);

  /* While it plays silently, the next click, tap or key press anywhere on
     the page turns the sound on. Not one on the film itself: its own buttons
     handle those. A touch that ended a scroll, or a key like Escape, doesn't
     count as one for the browser, so it's skipped (userActivation.isActive). */
  useEffect(() => {
    if (!waiting) return;
    const onGesture = (e: Event) => {
      if (frameRef.current?.contains(e.target as Node)) return;
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      soundOn();
    };
    const events = ["pointerup", "touchend", "keydown"] as const;
    events.forEach((t) => document.addEventListener(t, onGesture, true));
    return () => events.forEach((t) => document.removeEventListener(t, onGesture, true));
  }, [waiting, soundOn]);

  /* Played straight from the click, not from an effect after it: iPhones
     only allow sound when play() runs inside the tap itself. */
  const playNow = () => {
    const v = videoRef.current;
    if (!v) return;
    if (!userMuted.current) soundOn();
    setWanted(true);
    v.play().catch(() => {});
  };

  const togglePlay = () => {
    if (playing) {
      setWanted(false);
      videoRef.current?.pause();
    } else {
      playNow();
    }
  };

  const toggleSound = () => {
    if (muted) {
      userMuted.current = false;
      playNow();
    } else {
      userMuted.current = true;
      setMuted(true);
    }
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
            className={`${BUTTON} w-10`}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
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
