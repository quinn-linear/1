import { ImageResponse } from "next/og";
export function GET() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#fff8e6",
        color: "#171932",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
      }}
    >
      <div style={{ display: "flex" }}>
        {["#fa4732", "#0499bf", "#171932"].map((background) => (
          <div
            key={background}
            style={{
              width: 170,
              height: 170,
              borderRadius: 100,
              background,
              margin: "0 -15px",
            }}
          />
        ))}
      </div>
      <div style={{ fontSize: 144, fontWeight: 900, letterSpacing: -9 }}>
        Blink Press
      </div>
      <div style={{ fontSize: 36 }}>
        Three inks. Three taps. One daily print.
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
