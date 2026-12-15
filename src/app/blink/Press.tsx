"use client";
import { useState, useRef, useEffect } from "react";
import { daily, dayKey, run, limit, categories, type Category } from "./game";
import {
  advance,
  empty,
  gates,
  loadProgress,
  saveProgress,
  dailyGoal,
} from "./progress";
import s from "./press.module.css";

type Deal = {
  category: Category;
  day: string;
  seed: number;
  cards: ReturnType<typeof run>;
  rival?: number;
};
function deal(
  mode: "today" | "mix" | "link",
  selected: Category = "Mixed",
): Deal {
  const params = new URLSearchParams(location.search);
  const date = params.get("day") || "";
  const day =
    mode === "link" &&
    /^20\d\d-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date))
      ? date
      : dayKey();
  const code = Number(params.get("mix"));
  const seed =
    mode === "mix"
      ? 1 + Math.floor(Math.random() * 2_000_000_000)
      : mode === "link" &&
          Number.isInteger(code) &&
          code > 0 &&
          code <= 2_000_000_000
        ? code
        : 0;
  const category =
    mode === "link"
      ? (categories.find((c) => c === params.get("category")) ?? "Mixed")
      : selected;
  const cards = seed ? run(seed, category) : daily(day, category);
  const rival = Number(params.get("beat"));
  return {
    category,
    day,
    seed,
    cards,
    rival:
      mode === "link" &&
      params.has("beat") &&
      Number.isInteger(rival) &&
      rival >= 0 &&
      rival <= cards.length
        ? rival
        : undefined,
  };
}
function record(key: string, value = 0) {
  try {
    const best = Math.max(value, Number(localStorage.getItem(key)) || 0);
    if (value) localStorage.setItem(key, String(best));
    return best;
  } catch {
    return value;
  }
}
function storage(d: Deal) {
  return (
    "doubletake:" +
    (d.category === "Mixed" ? "" : d.category + ":") +
    (d.seed ? "mix" : d.day)
  );
}
type Round = {
  deal: Deal;
  index: number;
  phase: "ready" | "live" | "hit" | "over" | "won";
  choice?: string;
  deadline: number;
};
export default function Press() {
  const [round, setRound] = useState<Round>();
  const live = useRef<Round | null>(null);
  const answer = useRef<(i: number) => void>(() => {});
  const start = useRef<(d: Deal) => void>(() => {});
  const [rewards, setRewards] = useState(empty);
  const [notice, setNotice] = useState("");
  const progress = useRef(empty);
  const [best, setBest] = useState(0);
  const meter = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(true);
  const audible = useRef(true);
  useEffect(() => {
    let frame = 0,
      transition = 0;
    function show(r: Round) {
      live.current = r;
      setRound(r);
    }
    function tone(ok: boolean, n: number) {
      if (!audible.current || !window.AudioContext) return;
      try {
        const ctx = (audio.current ??= new AudioContext());
        if (ctx.state === "suspended") void ctx.resume();
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.type = ok ? "sine" : "triangle";
        o.frequency.value = ok ? 330 * 2 ** ((n % 12) / 12) : 190;
        o.frequency.exponentialRampToValueAtTime(
          ok ? o.frequency.value * 1.5 : 55,
          ctx.currentTime + 0.13,
        );
        g.gain.value = 0.085;
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
        o.connect(g).connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.23);
      } catch {
        /* Audio is optional. */
      }
    }
    function tick() {
      const r = live.current;
      if (!r || r.phase !== "live") return;
      const remaining = (r.deadline - performance.now()) / limit(r.index);
      if (remaining <= 0) {
        answer.current(-1);
        return;
      }
      if (meter.current) {
        meter.current.style.transform = `scaleX(${remaining})`;
        meter.current.style.background =
          remaining < 0.28 ? "#ff594e" : "#cdff52";
      }
      frame = requestAnimationFrame(tick);
    }
    start.current = (d) => {
      cancelAnimationFrame(frame);
      clearTimeout(transition);
      setNotice("");
      setBest(record(storage(d)));
      show({ deal: d, index: 0, phase: "ready", deadline: 0 });
    };
    answer.current = (i) => {
      const r = live.current;
      if (!r || !["ready", "live"].includes(r.phase)) return;
      cancelAnimationFrame(frame);
      const card = r.deal.cards[r.index];
      const choice =
        r.phase === "live" && performance.now() >= r.deadline
          ? undefined
          : card.choices[i];
      const ok = choice === card.answer;
      const score = r.index + Number(ok);
      tone(ok, r.index);
      if (ok) {
        setBest(record(storage(r.deal), score));
        const before = progress.current;
        const next = advance(
          before,
          dayKey(),
          r.deal.category,
          score === r.deal.cards.length,
        );
        progress.current = next;
        saveProgress(next);
        setRewards(next);
        const unlocked = categories.find(
          (cat) =>
            before.stars < (gates[cat] ?? 0) && next.stars >= (gates[cat] ?? 0),
        );
        if (unlocked) setNotice(`${unlocked} unlocked!`);
        else if (next.crowns.length > before.crowns.length)
          setNotice(`${r.deal.category} crowned!`);
        else if (next.today === dailyGoal) setNotice("Daily goal! +5 ★");
      }
      if (!ok || score === r.deal.cards.length) {
        show({ ...r, choice, phase: ok ? "won" : "over" });
        return;
      }
      show({ ...r, choice, phase: "hit" });
      transition = window.setTimeout(() => {
        show({
          deal: r.deal,
          index: score,
          phase: "live",
          deadline: performance.now() + limit(score),
        });
        frame = requestAnimationFrame(tick);
      }, 300);
    };
    function key(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const r = live.current;
      if (!r) return;
      if (/^[1-4]$/.test(e.key)) {
        e.preventDefault();
        answer.current(Number(e.key) - 1);
      } else if (
        e.code === "Space" &&
        (r.phase === "over" || r.phase === "won") &&
        !(e.target instanceof HTMLElement && e.target.closest("[data-extra]"))
      ) {
        e.preventDefault();
        start.current(r.deal);
      }
    }
    progress.current = loadProgress();
    setRewards(progress.current);
    const initial = deal("link");
    start.current(
      (gates[initial.category] ?? 0) > progress.current.stars &&
        initial.rival === undefined
        ? deal("today")
        : initial,
    );
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(transition);
      window.removeEventListener("keydown", key);
      void audio.current?.close();
      audio.current = null;
    };
  }, []);
  if (!round) return <main className={s.stage} />;
  const { deal: d, index, phase, choice } = round;
  const card = d.cards[index];
  const won = phase === "won",
    ended = won || phase === "over",
    marked = ended || phase === "hit";
  const streak = index + Number(won || phase === "hit");
  const result = `DOUBLE TAKE · ${d.category} · ${d.seed ? "Shuffle" : d.day}\n${streak}/${d.cards.length} ${won ? "👑" : choice ? "💥" : "⏱"} · ${won ? "Can you match me?" : "Can you beat me?"}`;
  function share() {
    const intent = new URL("https://twitter.com/intent/tweet");
    intent.searchParams.set("text", result);
    if (
      location.protocol === "https:" &&
      location.hostname !== "localhost" &&
      location.hostname !== "127.0.0.1"
    ) {
      const url = new URL("/blink", location.origin);
      url.searchParams.set(d.seed ? "mix" : "day", String(d.seed || d.day));
      if (d.category !== "Mixed") url.searchParams.set("category", d.category);
      url.searchParams.set("beat", String(streak));
      intent.searchParams.set("url", url.href);
    }
    window.open(intent.href, "_blank", "noopener,noreferrer");
  }
  return (
    <main className={s.stage} data-snow={d.category === "Christmas"}>
      <section className={s.game}>
        <header>
          <h1>
            DOUBLE <em>TAKE</em>
          </h1>
          <button
            data-extra
            aria-label="Sound"
            aria-pressed={sound}
            onClick={() => {
              audible.current = !sound;
              setSound(!sound);
            }}
          >
            Sound {sound ? "on" : "off"}
          </button>
        </header>

        <nav className={s.categories} aria-label="Category" data-extra>
          {categories.map((category) => (
            <button
              key={category}
              disabled={
                (phase !== "ready" && !ended) ||
                (gates[category] ?? 0) > rewards.stars
              }
              aria-pressed={d.category === category}
              onClick={() =>
                start.current(deal(d.seed ? "mix" : "today", category))
              }
            >
              {category === "Christmas" ? "🎄 " : ""}
              {category}
              {rewards.crowns.includes(category)
                ? " 👑"
                : (gates[category] ?? 0) > rewards.stars
                  ? ` · ${gates[category]}★`
                  : ""}
            </button>
          ))}
        </nav>
        <div className={s.rewards} aria-live="polite">
          <strong key={rewards.stars}>★ {rewards.stars}</strong>
          <span>
            {notice ||
              ((rewards.day === dayKey() ? rewards.today : 0) >= dailyGoal
                ? "Daily goal complete ✓"
                : `Today ${rewards.day === dayKey() ? rewards.today : 0}/${dailyGoal} · +5 ★`)}
          </span>
          <span>
            👑 {rewards.crowns.length}/{categories.length}
          </span>
        </div>
        {(phase === "ready" || ended) && (
          <div className={s.hint}>
            {rewards.stars < 20
              ? `+1 ★ per correct answer · ${rewards.stars < 5 ? 5 - rewards.stars : 20 - rewards.stars} ★ to ${rewards.stars < 5 ? "Food" : "Sports"}`
              : "Clear a deck to collect its crown."}
          </div>
        )}
        <div className={s.stats}>
          <span>
            {d.category !== "Mixed"
              ? `${d.category} · ${d.seed ? "Shuffle" : "Daily"}`
              : d.seed
                ? "SHUFFLE"
                : `DAILY · ${d.day}`}
          </span>
          <strong key={streak}>
            {streak} <small>IN A ROW</small>
          </strong>
          <span>
            {d.rival !== undefined
              ? `${d.rival === d.cards.length ? "MATCH" : "BEAT"} ${d.rival}`
              : `BEST ${best}`}
          </span>
        </div>
        <div className={s.clock}>
          {phase === "live" ? (
            <div ref={meter} />
          ) : (
            <div
              style={{ background: phase === "over" ? "#ff594e" : "#cdff52" }}
            />
          )}
        </div>
        <div className={s.prompt} aria-live="polite">
          {ended
            ? won
              ? "Clean sweep!"
              : choice
                ? `You picked ${choice}.`
                : "Time’s up!"
            : phase === "hit"
              ? `${card.answer} fits both!`
              : phase === "ready"
                ? "Which word fits BOTH clues?"
                : `Find the link · ${index + 1}/${d.cards.length}`}
        </div>
        <div className={s.pair} key={index}>
          {card.clues.map((clue, i) => (
            <div key={i}>
              <small>0{i + 1}</small>
              {clue}
            </div>
          ))}
          <b>&</b>
        </div>
        {!ended ? (
          <>
            <div className={s.choices}>
              {card.choices.map((word, i) => (
                <button
                  key={i}
                  disabled={marked}
                  data-right={marked && word === card.answer}
                  onClick={() => answer.current(i)}
                >
                  <kbd>{i + 1}</kbd>
                  {word}
                </button>
              ))}
            </div>
            <p>
              {phase === "ready"
                ? "Tap or press 1–4. The clock starts after this one."
                : "One miss ends your streak. The clock gets faster."}
            </p>
          </>
        ) : (
          <div className={s.end}>
            <div className={s.solution}>
              {card.answer}
              <small>
                {d.rival !== undefined
                  ? streak > d.rival
                    ? "YOU WIN"
                    : streak === d.rival
                      ? "TIED"
                      : "TRY AGAIN"
                  : won
                    ? "DECK CLEARED"
                    : "FITS BOTH"}
              </small>
            </div>
            <div className={s.actions}>
              <button onClick={() => start.current(d)}>Retry ↻</button>
              <button
                data-extra
                onClick={() => start.current(deal("mix", d.category))}
              >
                New deck →
              </button>
            </div>
            <div className={s.links} data-extra>
              <button className={s.x} onClick={share}>
                Share on X ↗
              </button>
            </div>
          </div>
        )}
        {phase === "ready" && (
          <div className={s.links} data-extra>
            <button
              onClick={() =>
                start.current(deal(d.seed ? "today" : "mix", d.category))
              }
            >
              {d.seed
                ? "Play today’s 20"
                : d.category === "Mixed"
                  ? "Shuffle all 72"
                  : `Shuffle ${d.category}`}{" "}
              →
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
