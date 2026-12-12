"use client";
import { useEffect, useRef, useState } from "react";
import {
  fish,
  caught,
  bonus,
  edition,
  inks,
  colors,
  position,
  score,
  total,
  type Edition,
} from "./game";
import { makePrint } from "./art";
import styles from "./press.module.css";

function bestOf(day: string, value = 0) {
  try {
    const key = "blink:" + day;
    const best = Math.max(value, Number(localStorage.getItem(key)) || 0);
    if (value) localStorage.setItem(key, String(best));
    return best;
  } catch {
    return value;
  }
}

export default function Press() {
  const canvas = useRef<HTMLCanvasElement>(null),
    needle = useRef<HTMLSpanElement>(null);
  const action = useRef(() => {});
  const [today, setToday] = useState<Edition>();
  const [marks, setMarks] = useState<number[]>([]);
  const [best, setBest] = useState(0);
  type Outcome = "lost" | "kept" | "crowned";
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [count, setCount] = useState(0);
  const bank = useRef(() => {});
  const pass = marks.length,
    done = outcome !== null,
    hunting = pass === 3 && !done;
  const site = fish(today?.seed ?? 0, count);
  const points = total(marks) + bonus(count);
  useEffect(() => {
    const context = canvas.current!.getContext("2d")!;
    let current = edition(new Date()),
      paint = makePrint(current),
      hits: number[] = [],
      start = performance.now(),
      frame = 0,
      offset = 0;
    let streak = 0,
      finished = false;
    function draw(now: number) {
      if (hits.length === 3) {
        const site = fish(current.seed, streak);
        offset =
          -site.side * Math.cos((2 * Math.PI * (now - start)) / site.period);
        needle.current!.style.left = 50 + offset * 47 + "%";
        paint(context, hits, offset, streak, true);
        frame = requestAnimationFrame(draw);
        return;
      }
      offset = position(now - start, hits.length, current.seed);
      needle.current!.style.left = 50 + offset * 47 + "%";
      paint(context, hits, offset);
      frame = requestAnimationFrame(draw);
    }
    function reset() {
      const next = edition(new Date());
      if (current.day !== next.day) {
        current = next;
        paint = makePrint(next);
      }
      streak = 0;
      finished = false;
      setCount(0);
      setOutcome(null);
      setToday(current);
      setBest(bestOf(current.day));
      hits = [];
      setMarks(hits);
      start = performance.now();
      draw(start);
    }
    function finish(result: Outcome) {
      cancelAnimationFrame(frame);
      finished = true;
      setOutcome(result);
      setCount(streak);
      paint(
        context,
        hits,
        0,
        streak,
        false,
        result === "lost" ? offset : undefined,
      );
      setBest(bestOf(current.day, total(hits) + bonus(streak)));
    }
    bank.current = () => {
      if (!finished && hits.length === 3) finish("kept");
    };
    action.current = () => {
      if (finished) {
        reset();
        return;
      }
      if (hits.length === 3) {
        cancelAnimationFrame(frame);
        if (!caught(fish(current.seed, streak), offset)) {
          streak = 0;
          finish("lost");
          return;
        }
        streak++;
        setCount(streak);
        if (streak === 9) {
          finish("crowned");
          return;
        }
        start = performance.now();
        draw(start);
        return;
      }
      // Stamp the last visible frame, not a later sample taken after input latency.
      hits = [...hits, offset];
      setMarks(hits);
      cancelAnimationFrame(frame);
      if (hits.length === 3) {
        start = performance.now();
        draw(start);
      } else {
        start = performance.now();
        draw(start);
      }
    };
    function key(e: KeyboardEvent) {
      if (
        e.code !== "Space" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof HTMLElement && e.target.closest("[data-share]"))
      )
        return;
      e.preventDefault();
      if (!e.repeat) action.current();
    }
    reset();
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", key);
    };
  }, []);
  function save() {
    const link = document.createElement("a");
    link.download = `blink-${today?.day}-${points}.png`;
    link.href = canvas.current!.toDataURL();
    link.click();
  }
  const result = `Blink Press · ${today?.day}\n${points} pts · 🐟 ${count}/9 · ${marks.map((v, i) => ["🟥", "🟦", "⬛"][i] + score(v)).join(" ")}\n`;
  function share() {
    const url = new URL("https://twitter.com/intent/tweet");
    url.searchParams.set("text", result);
    if (location.protocol === "https:")
      url.searchParams.set("url", location.origin + "/blink");
    window.open(url.href, "_blank", "noopener,noreferrer");
  }
  const controls = {
    onPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
      if (event.isPrimary && event.button === 0) action.current();
    },
    // Keyboard and assistive activation have no preceding pointer event.
    onClick(event: React.MouseEvent<HTMLButtonElement>) {
      if (event.detail === 0) action.current();
    },
  };
  return (
    <main className={styles.studio}>
      <header>
        <div className={styles.logo}>
          <i />
          <i />
          <i />
        </div>
        Blink Press<span>DAILY PRINT &nbsp; / &nbsp; {today?.day}</span>
      </header>
      <section>
        <button
          className={styles.paper}
          disabled={done}
          {...controls}
          aria-label={hunting ? "Catch fish" : "Stamp current ink"}
        >
          <canvas ref={canvas} width="1200" height="1440" />
        </button>
        <div className={styles.panel}>
          <div className={styles.meta}>
            <span>
              {done
                ? "FINAL PROOF"
                : hunting
                  ? `FOIL ${count}/9 · INK ${total(marks)}`
                  : `INK 0${pass + 1} / 03`}
            </span>
            <span>BEST &nbsp;{best || "—"}</span>
          </div>
          <div aria-live="polite">
            <h1 className={hunting || done ? styles.huntTitle : undefined}>
              {done ? (
                <>
                  {points} <small>pts</small>
                </>
              ) : hunting ? (
                <>{count ? `+${bonus(count)} at risk` : "Gone fishing."}</>
              ) : (
                <>
                  Catch the <br />
                  center<span style={{ color: colors[pass] }}>.</span>
                </>
              )}
            </h1>
            <p>
              {done
                ? outcome === "lost"
                  ? "Ink spill! Foil lost. Your ink score stays."
                  : outcome === "crowned"
                    ? "All nine! The crown is yours."
                    : `${today?.title} · ${count} gold fish kept.`
                : hunting
                  ? count
                    ? "Tap inside gold again or keep your print. One miss wipes all foil."
                    : "Tap or press Space when the dot enters gold. Catch nine fish to crown the cat."
                  : "Tap the print or press Space when the moving dot crosses the center line."}
            </p>
          </div>
          {hunting ? (
            <div className={styles.chain}>
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} data-gold={i < count} />
              ))}
            </div>
          ) : (
            <div className={styles.inks}>
              {inks.map((ink, i) => (
                <div key={ink} style={{ opacity: i > pass ? 0.5 : 1 }}>
                  <b style={{ background: colors[i] }} />
                  {ink}
                  <strong>
                    {i < pass ? score(marks[i]) : i === pass ? "NOW" : "—"}
                  </strong>
                </div>
              ))}
            </div>
          )}
          <div
            hidden={done}
            className={`${styles.track} ${hunting ? styles.hunt : ""}`}
          >
            {hunting && (
              <b
                className={styles.zone}
                style={{
                  left: 50 + 47 * site.target + "%",
                  width: 94 * site.radius + "%",
                }}
              />
            )}
            <span
              ref={needle}
              style={{ background: hunting ? colors[2] : colors[pass] }}
            />
          </div>
          <button className={styles.cta} {...controls}>
            {done
              ? "Print again"
              : hunting
                ? `Catch #${count + 1} · +${bonus(count + 1) - bonus(count)}`
                : "Stamp " + inks[pass]}{" "}
            <span>{done ? "↻" : "↓"}</span>
          </button>
          {hunting && (
            <button
              data-share
              className={styles.bank}
              onClick={() => bank.current()}
            >
              Keep print · {points} pts
            </button>
          )}
          {done && (
            <div data-share className={styles.share}>
              <button onClick={save}>Save PNG ↓</button>
              <button onClick={share}>Share on X ↗</button>
            </div>
          )}
        </div>
      </section>
      <footer>
        THREE-COLOR RISOGRAPH <span>NEW EDITION AT 00:00 UTC</span>
      </footer>
    </main>
  );
}
