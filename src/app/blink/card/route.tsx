import { ImageResponse } from "next/og";
export function GET() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#19152b",
        color: "#ffed60",
        fontSize: 126,
        fontWeight: 900,
        letterSpacing: -7,
      }}
    >
      DOUBLE TAKE
      <div
        style={{
          display: "flex",
          color: "#fff9ed",
          fontSize: 46,
          letterSpacing: 0,
        }}
      >
        Two clues. One word. No second chances.
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
