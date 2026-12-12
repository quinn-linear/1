"use client";
import { useEffect, useRef, useState } from "react";
import {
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
  const pass = marks.length,
    done = pass === 3;
  useEffect(() => {
    const context = canvas.current!.getContext("2d")!;
    let current = edition(new Date()),
      paint = makePrint(current),
      hits: number[] = [],
      start = performance.now(),
      frame = 0,
      offset = 0;
    function draw(now: number) {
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
      setToday(current);
      setBest(bestOf(current.day));
      hits = [];
      setMarks(hits);
      start = performance.now();
      draw(start);
    }
    action.current = () => {
      if (hits.length === 3) {
        reset();
        return;
      }
      // Stamp the last visible frame, not a later sample taken after input latency.
      hits = [...hits, offset];
      setMarks(hits);
      cancelAnimationFrame(frame);
      if (hits.length === 3) {
        paint(context, hits, 0);
        setBest(bestOf(current.day, total(hits)));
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
    link.download = `blink-${today?.day}-${total(marks)}.png`;
    link.href = canvas.current!.toDataURL();
    link.click();
  }
  const result = `Blink Press · ${today?.day}\n${total(marks)}/100  ${marks.map((v, i) => ["🟥", "🟦", "⬛"][i] + score(v)).join(" ")}\n`;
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
          aria-label="Stamp current ink"
        >
          <canvas ref={canvas} width="1200" height="1440" />
        </button>
        <div className={styles.panel}>
          <div className={styles.meta}>
            <span>{done ? "FINAL PROOF" : `INK 0${pass + 1} / 03`}</span>
            <span>BEST &nbsp;{best || "—"}</span>
          </div>
          <div aria-live="polite">
            <h1>
              {done ? (
                <>
                  {total(marks)}
                  <small> / 100</small>
                </>
              ) : (
                <>
                  Catch the <br />
                  center<span style={{ color: colors[pass] }}>.</span>
                </>
              )}
            </h1>
            <p>
              {done
                ? `${today?.title} · ${total(marks) === 100 ? "Perfect registration!" : "Your print is ready."}`
                : "Tap the print or press Space when the moving dot crosses the center line."}
            </p>
          </div>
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
          <div hidden={done} className={styles.track}>
            <span ref={needle} style={{ background: colors[pass] }} />
          </div>
          <button className={styles.cta} {...controls}>
            {done ? "Print again" : "Stamp " + inks[pass]}{" "}
            <span>{done ? "↻" : "↓"}</span>
          </button>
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
