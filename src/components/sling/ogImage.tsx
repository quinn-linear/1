/** Generic link preview for /sling: a construction drawing of a few planets, no player data. */
export const SLING_OG_ALT = "Sling: a daily one-tap orbit game";
export const SLING_OG_SIZE = { width: 1200, height: 630 };

const PAPER = "#f2f2f0";
const INK = "#26272b";
const PENCIL = "#606369";
const GHOST = "#dddedf";

const abs = (x: number, y: number, w: number, h: number) => ({ position: "absolute" as const, left: x, top: y, width: w, height: h, display: "flex" });

function Globe({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <div style={{ ...abs(x - r, y - r, 2 * r, 2 * r), borderRadius: r, border: `3px solid ${INK}`, background: PAPER }} />
      <div style={{ ...abs(x - r, y - r * 0.34, 2 * r, r * 0.68), borderRadius: "50%", border: `2px dashed ${INK}` }} />
      <div style={{ ...abs(x - r * 0.5, y - r, r, 2 * r), borderRadius: "50%", border: `2px solid ${INK}` }} />
      <div style={{ ...abs(x - r * 0.12, y - r, r * 0.24, 2 * r), borderRadius: "50%", border: `2px dashed ${INK}` }} />
    </>
  );
}

export function SlingOgImage() {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: PAPER, fontFamily: "sans-serif", color: INK }}>
      <div style={{ ...abs(0, 360, 1200, 2), background: GHOST }} />
      <div style={{ ...abs(820, 40, 2, 560), background: GHOST }} />
      <div style={{ ...abs(820 - 190, 360 - 190, 380, 380), borderRadius: 190, border: `2px dashed ${PENCIL}` }} />
      <Globe x={820} y={360} r={110} />
      <div style={{ ...abs(1050 - 70, 140 - 70, 140, 140), borderRadius: 70, border: `2px dashed ${PENCIL}` }} />
      <div style={{ ...abs(1050 - 34, 140 - 34, 68, 68), borderRadius: 34, border: `3px solid ${INK}`, background: PAPER }} />
      <div style={{ ...abs(980, 232, 16, 16), borderRadius: 8, background: INK }} />
      <div style={{ ...abs(80, 70, 600, 160), fontSize: 150, fontWeight: 600, letterSpacing: -6 }}>Sling</div>
      <div style={{ ...abs(84, 470, 700, 120), flexDirection: "column", fontSize: 36, lineHeight: 1.3 }}>
        <div style={{ display: "flex" }}>One tap. Planet to planet.</div>
        <div style={{ display: "flex", color: PENCIL }}>A new sky every day.</div>
      </div>
    </div>
  );
}
