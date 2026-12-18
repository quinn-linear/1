// A 12-second voting window and a 4-second reveal share the room's Redis clock.
const flags = [
  ["Japan", "white", "#bc002d"],
  ["Ireland", "#169b62 white #ff883e"],
  ["France", "#002654 white #ed2939"],
  ["Italy", "#009246 white #ce2b37"],
  ["Belgium", "#111111 #fdda24 #ef3340"],
  ["Germany", "#111111 #dd0000 #ffce00", 1],
  ["Netherlands", "#ae1c28 white #21468b", 1],
  ["Austria", "#ed2939 white #ed2939", 1],
  ["Ukraine", "#0057b7 #ffd700", 1],
  ["Poland", "white #dc143c", 1],
  ["Sweden", "#006aa7", "#fecc02"],
  ["Finland", "white", "#003580"],
  ["Denmark", "#c8102e", "white"],
  ["Estonia", "#4891d9 black white", 1],
  ["Lithuania", "#fdb913 #006a44 #c1272d", 1],
  ["Nigeria", "#008751 white #008751"],
];
export function question(round) {
  const pick = (round * 7 + Math.floor(round / 16) * 4) % flags.length;
  const answer = (round * 7 + Math.floor(round / 4)) % 3;
  const options = [
    pick,
    (pick + 1 + (round % 6)) % 16,
    (pick + 8 + (round % 7)) % 16,
  ];
  return {
    flag: flags[pick],
    answer,
    options: options.map((_, j) => flags[options[(j - answer + 3) % 3]][0]),
  };
}
export function drawFlag(c, [name, colors, style], x, y, w, h) {
  const stripes = colors.split(" ");
  stripes.forEach((color, j) => {
    c.fillStyle = color;
    if (style === 1)
      c.fillRect(
        x,
        y + (h * j) / stripes.length,
        w,
        Math.ceil(h / stripes.length),
      );
    else
      c.fillRect(
        x + (w * j) / stripes.length,
        y,
        Math.ceil(w / stripes.length),
        h,
      );
  });
  if (typeof style === "string") {
    c.fillStyle = style;
    if (name === "Japan") {
      c.beginPath();
      c.arc(x + w / 2, y + h / 2, h * 0.3, 0, 2 * Math.PI);
      c.fill();
    } else {
      c.fillRect(x + w * 0.31, y, w * 0.125, h);
      c.fillRect(x, y + h * 0.4, w, h * 0.2);
    }
  }
}
export function quiz() {
  let clock = 0,
    local = 0,
    locked = null,
    queue = null,
    players = [],
    online = false;
  function state() {
    const now = Date.now() + clock,
      round = Math.floor(now / 16000),
      seconds = (now % 16000) / 1000;
    return {
      round,
      seconds,
      choice: locked?.round === round ? locked.choice : null,
      players: online ? players : [{ name: "You", points: local }],
      ...question(round),
    };
  }
  return {
    state,
    choose(choice) {
      const s = state();
      if (s.seconds >= 12 || s.choice !== null) return;
      locked = { round: s.round, choice };
      if (online) queue = locked;
      else if (choice === s.answer) local++;
    },
    packet() {
      return queue;
    },
    sync(ms, peers, me) {
      if (!online) locked = null;
      online = true;
      clock = ms - Date.now();
      players = [me, ...peers]
        .filter((p) => p.z < -25)
        .sort((a, b) => b.points - a.points || a.slot - b.slot);
      if (
        queue &&
        (me.voted === queue.round || queue.round !== state().round)
      ) {
        if (me.voted !== queue.round) locked = null;
        queue = null;
      }
    },
    reset() {
      online = false;
      clock = 0;
      locked = queue = null;
      local = 0;
    },
  };
}
