import { planetPos } from "@/lib/sling/course";
import type { Course } from "@/lib/sling/course";
import type { RunSummary } from "@/lib/sling/share";
import { INK, drawPlanet, drawSparkle, halftone } from "./draw";

export const POSTCARD_W = 1200;
export const POSTCARD_H = 675;

function misprint(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, a: string, b: string, off = 4) {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = b;
  ctx.fillText(text, x + off, y + off * 0.7);
  ctx.fillStyle = a;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** A 1200x675 riso postcard of the run: the route you flew, your hops, stars and bullseyes. */
export function drawPostcard(canvas: HTMLCanvasElement, course: Course, run: RunSummary, dayNo: number, dateLabel: string, host: string, font: string) {
  canvas.width = POSTCARD_W;
  canvas.height = POSTCARD_H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = INK.paper;
  ctx.fillRect(0, 0, POSTCARD_W, POSTCARD_H);

  // Route map across the bottom half: the course turned on its side, left to right.
  const shown = Math.min(course.planets.length - 1, run.hops + 1);
  const pts = course.planets.slice(0, shown + 1).map((p) => ({ p, c: planetPos(p, 0) }));
  const minY = pts[pts.length - 1].c.y;
  const span = Math.max(1, -minY);
  const left = 90;
  const right = POSTCARD_W - 90;
  const mapTop = 380;
  const mapH = 220;
  const sx = (right - left) / Math.max(span, 900);
  const mx = (y: number) => left + -y * sx;
  const my = (x: number) => mapTop + (x / 360) * mapH;
  const scale = Math.max(0.18, Math.min(1, sx * 1.4));

  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.arc(POSTCARD_W - 170, 150, 210, 0, Math.PI * 2);
  ctx.fillStyle = halftone(ctx, INK.yellow, "light");
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.strokeStyle = INK.pink;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= Math.min(run.hops, pts.length - 1); i++) {
    const { c } = pts[i];
    if (i === 0) ctx.moveTo(mx(c.y), my(c.x));
    else ctx.lineTo(mx(c.y), my(c.x));
  }
  ctx.stroke();
  ctx.restore();

  pts.forEach(({ p, c }, i) => {
    const x = mx(c.y);
    const y = my(c.x);
    const r = Math.max(5, p.r * scale);
    if (i > run.hops) {
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = INK.blue;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    drawPlanet(ctx, x, y, r, p.ink);
    if (i > 0 && run.record[i - 1]) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.strokeStyle = INK.pink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  });

  ctx.textBaseline = "alphabetic";
  ctx.font = `800 150px ${font}`;
  misprint(ctx, "SLING", 80, 200, INK.blue, INK.pink, 7);
  ctx.font = `800 44px ${font}`;
  misprint(ctx, `#${dayNo}`, 86, 262, INK.pink, INK.yellow, 3);
  ctx.font = `500 28px ${font}`;
  ctx.fillStyle = INK.blue;
  ctx.fillText(dateLabel, 190, 260);

  ctx.textAlign = "right";
  ctx.font = `800 170px ${font}`;
  misprint(ctx, String(run.hops), POSTCARD_W - 260, 225, INK.pink, INK.blue, 6);
  ctx.textAlign = "left";
  ctx.font = `800 40px ${font}`;
  misprint(ctx, run.hops === 1 ? "HOP" : "HOPS", POSTCARD_W - 245, 225, INK.blue, INK.pink, 3);

  ctx.font = `700 32px ${font}`;
  ctx.textAlign = "right";
  drawSparkle(ctx, POSTCARD_W - 420, 300, 16, 0.3);
  ctx.fillStyle = INK.blue;
  ctx.textAlign = "left";
  ctx.fillText(`${run.stars} star${run.stars === 1 ? "" : "s"}`, POSTCARD_W - 395, 312);
  ctx.save();
  ctx.strokeStyle = INK.pink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(POSTCARD_W - 290, 300, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = INK.pink;
  ctx.beginPath();
  ctx.arc(POSTCARD_W - 290, 300, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK.blue;
  ctx.fillText(`${run.bullseyes} bullseye${run.bullseyes === 1 ? "" : "s"}`, POSTCARD_W - 265, 312);

  ctx.font = `500 26px ${font}`;
  ctx.fillStyle = INK.blue;
  ctx.fillText("one tap \u00B7 one orbit \u00B7 a new sky every day", 80, POSTCARD_H - 34);
  ctx.textAlign = "right";
  ctx.fillText(host, POSTCARD_W - 80, POSTCARD_H - 34);
}

export function postcardBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}
