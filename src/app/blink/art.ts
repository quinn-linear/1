import { colors, total, fish, bonus, type Edition } from "./game";

// Draw each screen once at export resolution. The press only moves cached plates.
export function makePrint({ day, seed, title }: Edition) {
  let state = seed;
  function random() {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  }
  function sheet() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1440;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(2, 2);
    return ctx;
  }
  function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function path(c: CanvasRenderingContext2D, d: string) {
    c.fill(new Path2D(d));
  }
  const plates = colors.map((color) => {
    const c = sheet();
    c.fillStyle = c.strokeStyle = color;
    return c;
  });
  const [sun, sea, cat] = plates;
  const x = 240 + random() * 120;
  disc(sun, x, 260, 185);
  sun.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 20; i++) sun.fillRect(0, 285 + i * 9, 600, 1 + i * 0.31);
  sun.globalCompositeOperation = "source-over";
  for (let i = 0; i < 12; i++) {
    const sx = 55 + random() * 490,
      sy = 65 + random() * 245;
    if (Math.hypot(sx - x, sy - 260) < 200) continue;
    sun.save();
    sun.translate(sx, sy);
    const r = 0.5 + random();
    sun.scale(r, r);
    path(sun, "M0 -17 Q2 -2 13 0 Q2 2 0 17 Q-2 2 -13 0 Q-2 -2 0 -17");
    sun.restore();
  }
  // Layered swells and a field of halftone spray.
  for (let i = 0; i < 8; i++) {
    sea.globalAlpha = 0.38 + i * 0.085;
    sea.beginPath();
    sea.moveTo(-60, 650);
    for (let j = -60; j <= 660; j += 3)
      sea.lineTo(
        j,
        335 +
          i * 31 +
          Math.sin(j / 65 + seed + i * 0.73) * 31 +
          Math.sin(j / 38 + i) * 13,
      );
    sea.lineTo(660, 650);
    sea.fill();
    sea.globalCompositeOperation = "destination-out";
    sea.lineWidth = 3;
    sea.stroke();
    sea.globalCompositeOperation = "source-over";
  }
  sea.globalAlpha = 1;
  for (let j = 0; j < 600; j += 7)
    for (let i = 0; i < 13; i++)
      disc(sea, j, 244 + i * 7 + Math.sin(j / 65 + seed) * 31, (i + 1) * 0.2);
  // A watchful cat, with paper cutouts for eyes and whiskers.
  cat.save();
  cat.translate(300, 405);
  cat.rotate((random() - 0.5) * 0.24);
  path(
    cat,
    "M-133 22 L-155 -152 Q-156 -168 -142 -158 L-59 -98 Q0 -114 59 -98 L142 -158 Q156 -168 155 -152 L133 22 Q128 78 72 98 Q123 140 135 302 H-135 Q-123 140 -72 98 Q-128 78 -133 22",
  );
  for (const side of [-1, 1]) {
    cat.save();
    cat.scale(side, 1);
    cat.globalCompositeOperation = "destination-out";
    path(cat, "M18 -10 Q47 -55 101 -27 Q77 22 18 -10");
    cat.globalCompositeOperation = "source-over";
    disc(cat, 61, -19, 16);
    for (let i = 0; i < 3; i++) {
      cat.lineWidth = 4;
      cat.beginPath();
      cat.moveTo(91, 25 + i * 10);
      cat.lineTo(218, 6 + i * 39);
      cat.stroke();
    }
    cat.restore();
  }
  cat.globalCompositeOperation = "destination-out";
  path(cat, "M-12 14 H12 L0 26 Z");
  cat.restore();
  for (const side of [0, 1]) {
    cat.save();
    if (side) {
      cat.translate(600, 0);
      cat.scale(-1, 1);
    }
    for (let i = 0; i < 14; i++) {
      cat.save();
      cat.translate(20 + random() * 155, 640);
      cat.rotate(random() * 1.6 - 1);
      const h = 60 + random() * 166;
      path(cat, `M0 0 Q-37 -65 0 -${h} Q32 -70 0 0`);
      cat.restore();
    }
    cat.restore();
  }
  // Break up flat fills with uninked paper flecks, fixed for this edition.
  for (const c of plates) {
    c.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 39000; i++) {
      c.globalAlpha = random() * 0.56;
      c.fillRect(random() * 600, random() * 650, random() * 1.7, 0.9);
    }
  }
  const base = sheet();
  base.fillStyle = "#fff8e6";
  base.fillRect(0, 0, 600, 720);
  base.fillStyle = colors[2];
  for (let i = 0; i < 46000; i++) {
    base.globalAlpha = random() * 0.13;
    base.fillRect(random() * 600, random() * 720, 1, 0.7);
  }
  base.globalAlpha = 1;
  for (const a of [23, 577])
    for (const b of [24, 626]) {
      base.fillRect(a - 8, b, 16, 1);
      base.fillRect(a, b - 8, 1, 16);
      base.beginPath();
      base.arc(a, b, 5, 0, Math.PI * 2);
      base.stroke();
    }
  base.font = "bold 33px Georgia, serif";
  base.fillText(title, 40, 676);
  base.font = "bold 14px monospace";
  base.textAlign = "right";
  base.fillText("BLINK PRESS  /  " + day, 560, 664);
  return (
    c: CanvasRenderingContext2D,
    marks: number[],
    moving: number,
    count = 0,
    hunting = false,
    miss?: number,
  ) => {
    c.save();
    c.scale(2, 2);
    c.drawImage(base.canvas, 0, 0, 600, 720);
    c.save();
    c.beginPath();
    c.rect(40, 40, 520, 570);
    c.clip();
    c.globalCompositeOperation = "multiply";
    plates.forEach((plate, i) => {
      c.globalAlpha = i > marks.length ? 0.24 : 1;
      const delta = marks[i] ?? (i === marks.length ? moving : 0);
      c.drawImage(plate.canvas, delta * 85, 0, 600, 720);
    });
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    for (let i = 0; i < count; i++) {
      const site = fish(seed, i);
      gild(c, 300 + site.target * 222, site.y, site.side);
    }
    if (hunting) {
      const site = fish(seed, count);
      gild(c, 300 + site.target * 222, site.y, site.side, true);
      gild(c, 300 + moving * 222, site.y, site.side);
    }
    if (count === 9) {
      c.save();
      c.translate(300 + marks[2] * 85, 292);
      c.fillStyle = "#ffce28";
      c.lineWidth = 4;
      c.strokeStyle = colors[2];
      const crown = new Path2D(
        "M-48 8 L-60 -45 L-25 -22 L0 -60 L25 -22 L60 -45 L48 8Z",
      );
      c.fill(crown);
      c.stroke(crown);
      c.restore();
    }
    if (miss !== undefined) {
      c.save();
      c.translate(300 + miss * 222, 158);
      c.fillStyle = colors[2];
      for (let i = 0; i < 18; i++) {
        c.rotate(2.4);
        disc(c, 0, 12 + i * 3, 3 + (i % 7));
      }
      disc(c, 0, 0, 38);
      c.fillStyle = "#fff8e6";
      c.textAlign = "center";
      c.font = "bold 30px monospace";
      c.fillText("><", 0, 10);
      c.restore();
    }
    c.restore();
    c.fillStyle = colors[2];
    c.textAlign = "right";
    c.font = "14px monospace";
    c.fillText(
      marks.length === 3
        ? `INK ${total(marks)} / 100  +  FOIL ${bonus(count)}`
        : "PROOF  /  " + (marks.length + 1) + " OF 3",
      560,
      685,
    );
    c.restore();
  };
}

function gild(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: number,
  ghost = false,
) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  const foil = c.createLinearGradient(-28, -12, 24, 12);
  ["#ac5504", "#ffda46", "#fffaca", "#ffba12", "#f9e379"].forEach((color, i) =>
    foil.addColorStop(i / 4, color),
  );
  c.fillStyle = foil;
  c.strokeStyle = "#221728";
  c.lineWidth = 2.5;
  const shape = new Path2D(
    "M-14 0 L-28 -12 L-26 12 Z M-14 0 Q2 -24 25 0 Q2 24 -14 0",
  );
  if (ghost) {
    c.setLineDash([4, 3]);
    c.strokeStyle = "#171932";
    c.fillStyle = "#fff8df99";
  }
  c.fill(shape);
  c.stroke(shape);
  c.fillStyle = "#171932";
  c.beginPath();
  c.arc(14, -2, 2.6, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
