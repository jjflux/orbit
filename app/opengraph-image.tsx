import { ImageResponse } from "next/og";

export const alt = "Orbit — Dodge. Collect. Climb the leaderboard.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Generated (not downloaded) neon Open Graph image for the landing page.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#05060a",
          backgroundImage:
            "radial-gradient(900px 900px at 12% -20%, rgba(0,240,255,0.18), transparent 60%), radial-gradient(800px 800px at 100% 120%, rgba(255,43,214,0.18), transparent 60%)",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 180, fontWeight: 800, letterSpacing: -4 }}>
          <span style={{ color: "#00f0ff" }}>Or</span>
          <span style={{ color: "#ff2bd6" }}>bit</span>
        </div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 44, color: "#8a94b0" }}>
          Dodge. Collect. Climb the leaderboard.
        </div>
      </div>
    ),
    { ...size }
  );
}
