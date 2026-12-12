"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { makeCourse, planetPos } from "@/lib/sling/course";
import { dayNumber, daySeed, localDayKey } from "@/lib/sling/daily";
import { parseDayRecord, recordRun, shareText, xIntentUrl, type DayRecord, type RunSummary } from "@/lib/sling/share";
import { createHaptics, warnStage, type HapticName, type Haptics } from "@/lib/sling/haptics";
import { STEP, decayProgress, launch, newGame, step, type DeathCause, type GameState } from "@/lib/sling/sim";
import { INK, burst, cameraTarget, drawScene, floater, grainUrl, newFx, ring, updateFx, type View } from "./draw";
import { drawPostcard, postcardBlob } from "./postcard";
import { createSfx, type Sfx } from "./sfx";

const KEY = "sling:v1";
const RESULT_DELAY_MS = 700;
const GUIDED_RUNS = 4;

const saved = {
  get(k: string): string | null {
    try {
      return window.localStorage.getItem(`${KEY}:${k}`);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      window.localStorage.setItem(`${KEY}:${k}`, v);
    } catch {
      // Private mode: progress lasts for this page view.
    }
  },
};


const isOver = (g: GameState) => g.phase === "dead";

/** Paper-coloured glow so text stays readable over the line work. */
const HALO = "0 0 2px #f2f2f0, 0 0 6px #f2f2f0, 0 0 12px #f2f2f0";

/**
 * Link in shared results. Builds hosted somewhere else (such as the single-file and Newgrounds builds) set
 * NEXT_PUBLIC_SLING_SHARE_URL, which may be empty for no link; otherwise it is this site's /sling page.
 */
const SHARE_URL = process.env.NEXT_PUBLIC_SLING_SHARE_URL;

/** The handwriting face for the pencilled notes, from the --font-hand variable. */
const handFont = (el: Element) => getComputedStyle(el).getPropertyValue("--font-hand").trim() || "cursive";

type Screen = "title" | "play" | "result";

interface Ui {
  screen: Screen;
  hops: number;
  stars: number;
  /** Waiting for the first fling of a run. */
  ready: boolean;
  run: RunSummary | null;
  cause: DeathCause | null;
  newBest: boolean;
  day: DayRecord;
  muted: boolean;
  haptics: boolean;
  hapticsSupported: boolean;
  note: string | null;
  fallbackText: string | null;
}

interface Api {
  act: () => void;
  restart: () => void;
}

function Hand({ children, className = "", style, ...rest }: { children: ReactNode; className?: string; style?: React.CSSProperties; "aria-label"?: string }) {
  return (
    <span className={className} style={{ fontFamily: "var(--font-hand), cursive", ...style }} {...rest}>
      {children}
    </span>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      data-ui
      type="button"
      onClick={onClick}
      className="pointer-events-auto flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium"
      style={{ borderColor: INK.faint, background: "rgba(242,242,240,0.85)" }}
      aria-pressed={on}
    >
      <span className="inline-block h-[7px] w-[7px] rounded-full border" style={{ borderColor: INK.ink, background: on ? INK.ink : "transparent" }} aria-hidden />
      {label}
    </button>
  );
}

/** Printer's crop marks at the card's corners. */
function CropMarks() {
  const line = { position: "absolute" as const, background: INK.faint };
  const marks = [
    { left: -14, top: -1, width: 10, height: 1 },
    { left: -1, top: -14, width: 1, height: 10 },
    { right: -14, top: -1, width: 10, height: 1 },
    { right: -1, top: -14, width: 1, height: 10 },
    { left: -14, bottom: -1, width: 10, height: 1 },
    { left: -1, bottom: -14, width: 1, height: 10 },
    { right: -14, bottom: -1, width: 10, height: 1 },
    { right: -1, bottom: -14, width: 1, height: 10 },
  ];
  return (
    <>
      {marks.map((m, i) => (
        <span key={i} aria-hidden style={{ ...line, ...m }} />
      ))}
    </>
  );
}

function Keycap({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-block min-w-[1.6em] rounded-[4px] border px-1.5 text-center font-[inherit] text-[11px] font-medium leading-[1.6]" style={{ borderColor: INK.faint, color: INK.ink }}>
      {children}
    </kbd>
  );
}

function RecordDots({ record }: { record: boolean[] }) {
  const shown = record.slice(0, 40);
  return (
    <div className="flex flex-wrap items-center gap-[4px]" aria-hidden>
      {shown.map((b, i) => (
        <span key={i} className="inline-block h-[8px] w-[8px] rounded-full border" style={{ borderColor: INK.ink, background: b ? INK.ink : "transparent" }} />
      ))}
      {record.length > shown.length && <span className="text-[11px]">+{record.length - shown.length}</span>}
    </div>
  );
}

export default function SlingGame() {
  const [today] = useState(() => {
    const now = new Date();
    const key = localDayKey(now);
    return { key, no: dayNumber(key), label: now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) };
  });
  const course = useMemo(() => makeCourse(daySeed(today.key)), [today.key]);
  const [ui, setUi] = useState<Ui>(() => ({
    screen: "title",
    hops: 0,
    stars: 0,
    ready: true,
    run: null,
    cause: null,
    newBest: false,
    day: parseDayRecord(saved.get(`day:${today.key}`)),
    muted: saved.get("muted") === "1",
    haptics: saved.get("haptics") !== "0",
    hapticsSupported: typeof navigator !== "undefined" && typeof navigator.vibrate === "function",
    note: null,
    fallbackText: null,
  }));
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const grainRef = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const sfx = useRef<Sfx | null>(null);
  const shareRef = useRef<() => void>(() => {});
  const muteRef = useRef<() => void>(() => {});
  const hapticsRef = useRef<() => void>(() => {});
  const haptics = useRef<Haptics | null>(null);
  const feel = (name: HapticName) => haptics.current?.play(name);
  const postcard = useRef<File | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sfx.current ??= createSfx(saved.get("muted") === "1");
    const audio = sfx.current;
    haptics.current ??= createHaptics(saved.get("haptics") !== "0");
    const buzz = haptics.current;
    let warned = 0;
    const view: View = { w: 1, h: 1, dpr: 1, camY: 0 };
    const fx = newFx();
    let font = getComputedStyle(wrap).fontFamily;
    let hand = handFont(wrap);
    void document.fonts?.ready.then(() => {
      font = getComputedStyle(wrap).fontFamily;
      hand = handFont(wrap);
    });
    let game: GameState = newGame(course);
    let mode: Screen = "title";
    let snapCam = true;
    let deadAt = 0;
    let resultAt = 0;
    let runs = Number(saved.get("runs")) || 0;
    let day = parseDayRecord(saved.get(`day:${today.key}`));
    let pending: Partial<Ui> | null = null;

    if (grainRef.current) grainRef.current.style.backgroundImage = `url(${grainUrl()})`;
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      // Sharp on phones, but large desktop canvases stay under ~2.5M pixels.
      const area = Math.max(1, r.width * r.height);
      view.dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2_500_000 / area));
      view.w = Math.max(1, r.width);
      view.h = Math.max(1, r.height);
      canvas.width = Math.round(view.w * view.dpr);
      canvas.height = Math.round(view.h * view.dpr);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    const restart = () => {
      game = newGame(course);
      fx.trail = [];
      fx.particles = [];
      fx.rings = [];
      fx.floaters = [];
      fx.shake = 0;
      snapCam = true;
      mode = "play";
      pending = null;
      setUi((u) => ({ ...u, screen: "play", hops: 0, stars: 0, ready: true, run: null, cause: null, newBest: false, note: null, fallbackText: null }));
    };

    const act = () => {
      if (game.phase === "dead") {
        if (mode === "result" && performance.now() - resultAt > 220) restart();
        return;
      }
      launch(game);
    };
    api.current = { act, restart };

    const handleEvents = () => {
      for (const e of game.events) {
        if (e.type === "launch") {
          audio.launch();
          warned = 0;
          ring(fx, e.x, e.y, 3, 16, false, 0.3);
          if (mode === "title") {
            mode = "play";
            setUi((u) => ({ ...u, screen: "play", ready: false }));
          } else setUi((u) => (u.ready ? { ...u, ready: false } : u));
        } else if (e.type === "capture") {
          const p = course.planets[e.planet];
          const c = planetPos(p, game.t);
          ring(fx, c.x, c.y, p.r, p.capture + 14, !e.bullseye, 0.55);
          if (e.fresh) {
            audio.capture(game.hops, e.bullseye);
            burst(fx, e.x, e.y, reduced ? 4 : 10, 110);
            if (e.bullseye) floater(fx, c.x, c.y - p.r - 22, "bullseye!");
            buzz.play(e.bullseye ? "bullseye" : "capture");
            const hops = game.hops;
            setUi((u) => ({ ...u, hops }));
          }
        } else if (e.type === "star") {
          audio.star();
          buzz.play("star");
          burst(fx, e.x, e.y, reduced ? 3 : 7, 80);
          floater(fx, e.x, e.y - 18, "+1 star");
          const stars = game.stars;
          setUi((u) => ({ ...u, stars }));
        } else if (e.type === "dead") {
          audio.crash();
          burst(fx, e.x, e.y, reduced ? 8 : 26, 200);
          ring(fx, e.x, e.y, 6, 70, false, 0.6);
          fx.shake = 14;
          buzz.play(e.cause === "crash" ? "crash" : "drift");
          deadAt = performance.now();
          const run: RunSummary = { hops: game.hops, stars: game.stars, bullseyes: game.bullseyes, record: game.record.slice() };
          const r = recordRun(day, run);
          day = r.day;
          saved.set(`day:${today.key}`, JSON.stringify(day));
          runs += 1;
          saved.set("runs", String(runs));
          pending = { run, cause: e.cause, newBest: r.newBest, day };
        }
      }
      game.events.length = 0;
    };

    let last = performance.now();
    let acc = 0;
    let raf = 0;
    const frame = (now: number) => {
      // Slow frames still advance in fixed steps, so the course plays the same at any frame rate.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (game.phase !== "dead") {
        acc += dt;
        while (acc >= STEP) {
          step(game, STEP);
          acc -= STEP;
          if (game.events.length) handleEvents();
          if (isOver(game)) break;
        }
        const stage = game.phase === "orbit" ? warnStage(decayProgress(game)) : 0;
        if (stage > warned) buzz.play(stage === 1 ? "warn1" : "warn2");
        warned = game.phase === "orbit" ? Math.max(warned, stage) : 0;
        fx.trail.push({ x: game.x, y: game.y });
        if (fx.trail.length > 22) fx.trail.shift();
      } else if (fx.trail.length) fx.trail.shift();
      updateFx(fx, dt);
      const target = cameraTarget(game, view);
      if (snapCam) {
        view.camY = target;
        snapCam = false;
      } else view.camY += (target - view.camY) * (1 - Math.exp(-dt * 4.5));
      drawScene(ctx, { game, view, fx, now, font, hand, guide: runs < GUIDED_RUNS && game.hops < 2, reduced });
      if (pending && game.phase === "dead" && mode !== "result" && now - deadAt > RESULT_DELAY_MS) {
        mode = "result";
        resultAt = now;
        const extra = pending;
        if (extra.newBest) buzz.play("newBest");
        setUi((u) => ({ ...u, ...extra, screen: "result", note: null, fallbackText: null }));
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const onControl = (e.target as HTMLElement | null)?.closest?.("button, a, input, textarea");
      const k = e.key;
      if (k === " " || k === "Enter" || k === "ArrowUp" || k === "w" || k === "W") {
        if (onControl) return;
        e.preventDefault();
        if (!e.repeat) act();
      } else if (k === "r" || k === "R") {
        if (!e.repeat) restart();
      } else if (k === "m" || k === "M") {
        muteRef.current();
      } else if (k === "h" || k === "H") {
        hapticsRef.current();
      } else if ((k === "s" || k === "S") && mode === "result") {
        shareRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", onKey);
      api.current = null;
    };
  }, [course, today.key]);

  const best = ui.day.best ?? ui.run;
  const url = SHARE_URL !== undefined ? SHARE_URL : typeof window === "undefined" ? "" : `${window.location.origin}/sling`;
  const host = url.replace(/^https?:\/\//, "").replace(/\/$/, "") || "a daily one-tap orbit game";
  const text = best ? shareText(today.no, best, Math.max(1, ui.day.tries), url) : "";

  const fontFamily = () => (wrapRef.current ? getComputedStyle(wrapRef.current).fontFamily : "sans-serif");
  const makePostcard = async (): Promise<File | null> => {
    if (!best) return null;
    try {
      await document.fonts?.ready;
      const c = document.createElement("canvas");
      drawPostcard(c, course, best, today.no, today.label, host, fontFamily(), wrapRef.current ? handFont(wrapRef.current) : "cursive");
      const blob = await postcardBlob(c);
      return blob ? new File([blob], `sling-${today.no}.png`, { type: "image/png" }) : null;
    } catch {
      return null;
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setUi((u) => ({ ...u, note: "Copied. Paste it anywhere.", fallbackText: null }));
    } catch {
      setUi((u) => ({ ...u, note: null, fallbackText: text }));
    }
  };

  // The share sheet has to open straight from the tap (Safari drops it after async work), so the postcard is drawn ahead of time.
  const share = () => {
    if (!best) return;
    const file = postcard.current;
    const withImage = file && navigator.canShare?.({ files: [file], text }) ? { files: [file], text } : null;
    if (withImage || (navigator.share && window.matchMedia("(pointer: coarse)").matches)) {
      navigator.share(withImage ?? { text }).catch((err: Error) => {
        if (err?.name !== "AbortError") void copy();
      });
      return;
    }
    void copy();
  };

  const saveImage = async () => {
    const file = await makePostcard();
    if (!file) return;
    const href = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = href;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 4000);
  };

  const toggleMute = () => {
    const s = sfx.current;
    const next = !(s?.muted ?? ui.muted);
    if (s) s.muted = next;
    saved.set("muted", next ? "1" : "0");
    setUi((u) => ({ ...u, muted: next }));
  };

  const toggleHaptics = () => {
    const h = haptics.current;
    const next = !(h?.enabled ?? ui.haptics);
    if (h) {
      h.enabled = next;
      if (next) h.play("tap");
    }
    saved.set("haptics", next ? "1" : "0");
    setUi((u) => ({ ...u, haptics: next }));
  };

  useEffect(() => {
    shareRef.current = share;
    muteRef.current = toggleMute;
    hapticsRef.current = toggleHaptics;
  });

  const bestKey = ui.screen === "result" && best ? `${best.hops}/${best.stars}/${best.bullseyes}/${best.record.join()}` : "";
  useEffect(() => {
    if (!bestKey) return;
    let live = true;
    void makePostcard().then((f) => {
      if (live) postcard.current = f;
    });
    return () => {
      live = false;
    };
    // makePostcard reads the current best, which bestKey captures.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bestKey]);

  const inPlay = ui.screen !== "title";
  const run = ui.run;

  return (
    <main className="fixed inset-0 select-none overflow-hidden" style={{ background: INK.paper, color: INK.ink, fontFamily: "var(--font-sling), ui-sans-serif, system-ui, sans-serif" }}>
      <div className="flex h-full w-full justify-center">
        <aside className="hidden w-[280px] shrink-0 flex-col justify-between px-8 py-10 lg:flex">
          <div>
            <div className="text-[52px] font-semibold leading-none tracking-[-0.04em]">Sling</div>
            <p className="mt-4 text-[15px] leading-snug" style={{ color: INK.pencil }}>
              A one-tap orbit game. Same sky for everyone, a new one every day.
            </p>
          </div>
          <ol className="space-y-3 text-[14px] leading-snug">
            {[
              ["Fling.", "You orbit a planet. Let go and you fly straight along your orbit."],
              ["Catch.", "Cross a dashed ring and its planet grabs you."],
              ["Hurry.", "Orbits decay. Wait too long and you crash."],
              ["Show off.", "Aim dead centre for a bullseye. Collect stars on the way."],
            ].map(([head, body], i) => (
              <li key={head} className="flex gap-3">
                <Hand className="w-4 shrink-0 text-[20px] leading-[1]">{i + 1}</Hand>
                <span>
                  <b className="font-semibold">{head}</b> <span style={{ color: INK.pencil }}>{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </aside>

        <div
          ref={wrapRef}
          className="relative h-full w-full touch-none overflow-hidden lg:border-x"
          style={{ maxWidth: "min(100vw, calc(100dvh * 0.62))", borderColor: INK.faint, WebkitTapHighlightColor: "transparent" }}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            if ((e.target as HTMLElement).closest("[data-ui]")) return;
            e.preventDefault();
            // Felt straight away, in the tap itself, whatever the tap does next.
            feel("tap");
            api.current?.act();
          }}
          onContextMenu={(e) => e.preventDefault()}
          role="application"
          aria-label="Sling. Tap, click or press Space to fling."
        >
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />
          <div ref={grainRef} className="pointer-events-none absolute inset-0" style={{ backgroundSize: "180px 180px" }} aria-hidden />

          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-4 pt-[max(14px,env(safe-area-inset-top))]" style={{ textShadow: HALO }}>
            <div className="flex items-center justify-between gap-3">
              <div className="text-[14px] font-medium tracking-[-0.01em]">
                Sling <span style={{ color: INK.pencil }}>#{today.no}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Toggle on={!ui.muted} onClick={toggleMute} label="Sound" />
                {ui.hapticsSupported && <Toggle on={ui.haptics} onClick={toggleHaptics} label="Buzz" />}
              </div>
            </div>
            {inPlay && (
              <div className="mt-1 flex flex-col items-center" aria-live="off">
                <div className="text-[48px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{ui.hops}</div>
                <Hand className="mt-0.5 text-[19px] leading-none" style={{ color: INK.pencil }}>
                  {ui.stars > 0 ? `${ui.stars} ${ui.stars === 1 ? "star" : "stars"}` : "hops"}
                </Hand>
              </div>
            )}
          </div>

          {ui.screen === "title" && (
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-[11vh]" style={{ textShadow: HALO }}>
              <div>
                <h1 className="text-[min(24vw,104px)] font-semibold leading-[0.9] tracking-[-0.05em]">Sling</h1>
                <p className="mt-3 max-w-[17em] text-[16px] leading-snug" style={{ color: INK.pencil }}>
                  Fling from planet to planet. Land inside the dashed rings. Don&rsquo;t wait too long.
                </p>
                {ui.day.best && (
                  <Hand className="mt-3 block text-[24px] leading-none">
                    today&rsquo;s best: {ui.day.best.hops} ({ui.day.tries} {ui.day.tries === 1 ? "try" : "tries"})
                  </Hand>
                )}
              </div>
              <div className="flex items-end justify-between gap-4">
                <div className="text-[15px] font-medium leading-tight">
                  <div>{today.label}.</div>
                  <div style={{ color: INK.pencil }}>Daily sky #{today.no}</div>
                </div>
                <div className="text-right">
                  <div className="animate-pulse text-[16px] font-semibold motion-reduce:animate-none">Tap to fling</div>
                  <div className="mt-1 text-[12px]" style={{ color: INK.pencil }}>
                    or press <Keycap>Space</Keycap>
                  </div>
                </div>
              </div>
            </div>
          )}

          {ui.screen === "play" && ui.ready && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 pb-[max(28px,env(safe-area-inset-bottom))] text-center text-[16px] font-semibold" style={{ textShadow: HALO }}>
              Tap to fling
            </div>
          )}

          {ui.screen === "result" && run && (
            <div className="absolute inset-0 flex items-center justify-center px-6" style={{ background: "rgba(242,242,240,0.6)" }}>
              <div data-ui role="dialog" aria-modal="false" aria-labelledby="sling-result" className="relative w-full max-w-[320px] border p-5" style={{ background: INK.paper, borderColor: INK.pencil }}>
                <CropMarks />
                <div className="flex items-baseline justify-between text-[13px] font-medium">
                  <span>Sling #{today.no}</span>
                  <span style={{ color: INK.pencil }}>{ui.cause === "crash" ? "Orbit decayed" : "Lost in space"}</span>
                </div>
                <div id="sling-result" className="mt-3 flex items-end gap-2" aria-live="polite">
                  <span className="text-[84px] font-semibold leading-[0.8] tracking-[-0.05em] tabular-nums">{run.hops}</span>
                  <span className="pb-1 text-[18px] font-medium">{run.hops === 1 ? "hop" : "hops"}</span>
                  {ui.newBest && (
                    <Hand className="mb-auto ml-auto -rotate-6 text-[26px] leading-none" aria-label="New best today">
                      new best!
                    </Hand>
                  )}
                </div>
                <div className="mt-3 text-[13px]" style={{ color: INK.pencil }}>
                  {ui.newBest ? "Best today" : `Best today: ${ui.day.best?.hops ?? 0}`} · try {ui.day.tries} · {run.stars} {run.stars === 1 ? "star" : "stars"} · {run.bullseyes}{" "}
                  {run.bullseyes === 1 ? "bullseye" : "bullseyes"}
                </div>
                {run.record.length > 0 && (
                  <div className="mt-3">
                    <RecordDots record={run.record} />
                  </div>
                )}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    autoFocus
                    onClick={() => {
                      feel("tap");
                      api.current?.restart();
                    }}
                    className="rounded-full border py-2.5 text-[15px] font-semibold"
                    style={{ background: INK.ink, borderColor: INK.ink, color: INK.paper }}
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      feel("button");
                      share();
                    }}
                    className="rounded-full border py-2.5 text-[15px] font-semibold"
                    style={{ borderColor: INK.ink }}
                  >
                    Share
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] underline decoration-[#c3c5c9] underline-offset-4">
                  <a href={xIntentUrl(text)} target="_blank" rel="noopener noreferrer">
                    Post on X
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      feel("button");
                      void copy();
                    }}
                    className="underline decoration-[#c3c5c9] underline-offset-4"
                  >
                    Copy text
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      feel("button");
                      void saveImage();
                    }}
                    className="underline decoration-[#c3c5c9] underline-offset-4"
                  >
                    Save postcard
                  </button>
                </div>
                {ui.note && (
                  <p className="mt-2 text-center text-[13px] font-medium" role="status">
                    {ui.note}
                  </p>
                )}
                {ui.fallbackText && (
                  <textarea
                    readOnly
                    value={ui.fallbackText}
                    onFocus={(e) => e.currentTarget.select()}
                    className="mt-2 h-24 w-full resize-none border p-2 text-[12px]"
                    style={{ borderColor: INK.faint, background: "transparent" }}
                    aria-label="Your result, ready to copy"
                  />
                )}
                <p className="mt-3 text-center text-[12px]" style={{ color: INK.pencil }}>
                  Tap outside or press <Keycap>Space</Keycap> to go again
                </p>
              </div>
            </div>
          )}
        </div>

        <aside className="hidden w-[280px] shrink-0 flex-col justify-end gap-6 px-8 py-10 lg:flex">
          <div className="text-[15px] font-medium leading-snug">
            <div>{today.label}.</div>
            <div style={{ color: INK.pencil }}>Daily sky #{today.no}</div>
            <Hand className="mt-3 block text-[22px] leading-tight">
              best {ui.day.best?.hops ?? "–"}, {ui.day.tries} {ui.day.tries === 1 ? "try" : "tries"}
            </Hand>
          </div>
          <ul className="space-y-2 text-[13px]" style={{ color: INK.pencil }}>
            <li>
              <Keycap>Space</Keycap> fling
            </li>
            <li>
              <Keycap>R</Keycap> restart
            </li>
            <li>
              <Keycap>S</Keycap> share result
            </li>
            <li>
              <Keycap>M</Keycap> sound
            </li>
            {ui.hapticsSupported && (
              <li>
                <Keycap>H</Keycap> vibration
              </li>
            )}
          </ul>
        </aside>
      </div>
    </main>
  );
}
