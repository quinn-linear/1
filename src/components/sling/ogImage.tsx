/** Generic link preview for /sling: the logo and a few planets, no player data. */
export const SLING_OG_ALT = "SLING: a daily one-tap orbit game";
export const SLING_OG_SIZE = { width: 1200, height: 630 };

const PAPER = "#f4ecda";
const BLUE = "#2c4bb0";
const PINK = "#ff4f9a";
const YELLOW = "#ffc61a";

function Planet({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, background: color, border: `4px solid ${BLUE}`, display: "flex" }} />
  );
}

function Ring({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, border: `4px dashed ${color}`, display: "flex" }} />;
}

export function SlingOgImage() {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: PAPER, fontFamily: "sans-serif" }}>
      <div style={{ position: "absolute", right: -60, top: -120, width: 520, height: 520, borderRadius: 260, background: "#ffe08a", display: "flex" }} />
      <Ring x={760} y={430} r={110} color={PINK} />
      <Planet x={760} y={430} r={56} color={PINK} />
      <Ring x={1010} y={240} r={92} color={BLUE} />
      <Planet x={1010} y={240} r={44} color={YELLOW} />
      <div style={{ position: "absolute", left: 640, top: 520, width: 300, height: 8, background: PINK, transform: "rotate(-28deg)", display: "flex" }} />
      <div style={{ position: "absolute", left: 900, top: 380, width: 28, height: 28, borderRadius: 14, background: YELLOW, border: `5px solid ${BLUE}`, display: "flex" }} />
      <div style={{ position: "absolute", left: 76, top: 110, display: "flex", fontSize: 190, fontWeight: 900, letterSpacing: -8, color: PINK }}>SLING</div>
      <div style={{ position: "absolute", left: 68, top: 104, display: "flex", fontSize: 190, fontWeight: 900, letterSpacing: -8, color: BLUE }}>SLING</div>
      <div style={{ position: "absolute", left: 76, top: 360, display: "flex", flexDirection: "column", fontSize: 40, color: BLUE, lineHeight: 1.25 }}>
        <div style={{ display: "flex" }}>One tap. Planet to planet.</div>
        <div style={{ display: "flex", color: PINK }}>A new sky every day.</div>
      </div>
    </div>
  );
}
