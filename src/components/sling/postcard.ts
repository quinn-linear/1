import { planetPos } from "@/lib/sling/course";
import type { Course } from "@/lib/sling/course";
import type { RunSummary } from "@/lib/sling/share";
import { INK, arrowHead, drawBody, planetLabel } from "./draw";

export const POSTCARD_W = 1200;
export const POSTCARD_H = 675;

/** A 1200x675 construction drawing of the run: the route you flew, with your hops, stars and bullseyes. */
export function drawPostcard(canvas: HTMLCanvasElement, course: Course, run: RunSummary, dayNo: number, dateLabel: string, host: string, font: string, hand: string) {
  canvas.width = POSTCARD_W;
  canvas.height = POSTCARD_H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = INK.paper;
  ctx.fillRect(0, 0, POSTCARD_W, POSTCARD_H);

  // The course turned on its side, left to right.
  const shown = Math.min(course.planets.length - 1, run.hops + 1);
  // A run from a checkpoint only records the hops after it.
  const start = course.sectors[run.from]?.from ?? 0;
  const pts = course.planets.slice(0, shown + 1).map((p) => ({ p, c: planetPos(p, 0) }));
  // Distance along the route, with each warp closed up to an ordinary hop.
  const along: number[] = [0];
  for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + (pts[i - 1].p.kind === "hole" ? 200 : pts[i - 1].c.y - pts[i].c.y));
  const span = Math.max(1, along[along.length - 1]);
  const left = 110;
  const right = POSTCARD_W - 110;
  const mapTop = 330;
  const mapH = 220;
  const sx = (right - left) / Math.max(span, 900);
  const mx = (d: number) => left + d * sx;
  const my = (x: number) => mapTop + (x / 360) * mapH;
  const scale = Math.max(0.2, Math.min(1, sx * 1.4));
  const axisY = mapTop + mapH / 2;

  // Construction lines.
  ctx.strokeStyle = INK.ghost;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(60, axisY);
  ctx.lineTo(POSTCARD_W - 60, axisY);
  for (const d of along) {
    ctx.moveTo(mx(d), mapTop - 50);
    ctx.lineTo(mx(d), mapTop + mapH + 50);
  }
  ctx.stroke();

  // The route, as a pencil line.
  ctx.save();
  ctx.strokeStyle = INK.ink;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= Math.min(run.hops, pts.length - 1); i++) {
    const { c } = pts[i];
    if (i === 0) ctx.moveTo(mx(along[i]), my(c.x));
    else ctx.lineTo(mx(along[i]), my(c.x));
  }
  ctx.stroke();
  ctx.restore();

  pts.forEach(({ p, c }, i) => {
    const x = mx(along[i]);
    const y = my(c.x);
    const r = Math.max(8, p.r * scale * 1.2);
    if (i > run.hops) {
      ctx.save();
      ctx.setLineDash([6, 7]);
      ctx.strokeStyle = INK.pencil;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    drawBody(ctx, p.kind, x, y, r, 1, i * 0.7, 1.6, { well: r * 2.4, seed: i });
    if (i > start && run.record[i - 1 - start]) {
      ctx.save();
      ctx.strokeStyle = INK.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  });

  // Pencilled notes on the first and last planet.
  ctx.fillStyle = INK.pencil;
  ctx.font = `34px ${hand}`;
  ctx.textAlign = "center";
  ctx.fillText("A", mx(along[0]) - 26, mapTop - 18);
  const lastIdx = Math.min(run.hops, pts.length - 1);
  if (lastIdx > 0) ctx.fillText(planetLabel(lastIdx), mx(along[lastIdx]) + 4, mapTop - 18);

  // A sweeping arrow over the top, like an orbit diagram.
  ctx.save();
  ctx.strokeStyle = INK.pencil;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(430, 200);
  ctx.quadraticCurveTo(620, 40, 820, 150);
  ctx.stroke();
  arrowHead(ctx, 820, 150, Math.atan2(150 - 40, 820 - 620), 12);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK.ink;
  ctx.font = `600 120px ${font}`;
  ctx.fillText("Sling", 76, 170);

  ctx.textAlign = "right";
  ctx.font = `600 150px ${font}`;
  ctx.fillText(String(run.hops), POSTCARD_W - 150, 200);
  ctx.textAlign = "left";
  ctx.font = `500 34px ${font}`;
  ctx.fillText(run.hops === 1 ? "hop" : "hops", POSTCARD_W - 140, 200);
  ctx.fillStyle = INK.pencil;
  ctx.font = `34px ${hand}`;
  ctx.textAlign = "right";
  ctx.fillText(`${run.stars} ${run.stars === 1 ? "star" : "stars"}, ${run.bullseyes} ${run.bullseyes === 1 ? "bullseye" : "bullseyes"}`, POSTCARD_W - 80, 250);
  if (run.sector > 0) ctx.fillText(`through ${run.sector} black ${run.sector === 1 ? "hole" : "holes"}`, POSTCARD_W - 80, 290);

  ctx.textAlign = "left";
  ctx.fillStyle = INK.ink;
  ctx.font = `500 30px ${font}`;
  ctx.fillText(`${dateLabel}. Daily sky #${dayNo}.`, 76, POSTCARD_H - 76);
  ctx.fillText(host, 76, POSTCARD_H - 36);
}

export function postcardBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}
