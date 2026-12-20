import { ImageResponse } from "next/og";

export const alt =
  "VJ Dolly (@naomimouymumu) — Official Portal & TOP-1919 Dance LIVE Thailand";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "radial-gradient(circle at 82% 20%, rgba(255,77,148,0.42), transparent 46%), radial-gradient(circle at 14% 85%, rgba(255,46,136,0.28), transparent 48%), linear-gradient(135deg, #09090d 0%, #160e1f 52%, #0c0912 100%)",
          color: "#fff5f9",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top badges */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 22px",
              borderRadius: "999px",
              border: "1px solid rgba(255,182,217,0.35)",
              background: "rgba(255,77,148,0.18)",
              fontSize: 22,
              fontWeight: 700,
              color: "#ffd6e9",
            }}
          >
            <span>✨ OFFICIAL GLOBAL PORTAL • THAILAND</span>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "999px",
              border: "1px solid rgba(255,182,217,0.25)",
              background: "rgba(18,14,26,0.85)",
              fontSize: 20,
              fontWeight: 600,
              color: "#ffb6d9",
            }}
          >
            Daily LIVE 04:00 – 08:00 ICT
          </div>
        </div>

        {/* Center Brand Hero */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              fontSize: 92,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              lineHeight: 1,
              color: "#fff5f9",
            }}
          >
            VJ DOLLY
          </div>
          <div
            style={{
              fontSize: 34,
              fontWeight: 700,
              color: "#ff8dbd",
            }}
          >
            Soft, Curvy & Radiant • Your Thai Lucky Charm 💕
          </div>
          <div
            style={{
              fontSize: 26,
              color: "#dfc8d4",
              maxWidth: "960px",
              lineHeight: 1.35,
            }}
          >
            Dance VJ @naomimouymumu • TOP-1919 (@top1919s) — DM me on TikTok, I
            reply personally! Plus 1-on-1 Live Call in 13 Languages.
          </div>
        </div>

        {/* Bottom Platform Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,182,217,0.22)",
            paddingTop: "24px",
            fontSize: 22,
            color: "#ffd6e9",
          }}
        >
          <div style={{ display: "flex", gap: "24px", fontWeight: 700 }}>
            <span>🎵 Dolly&apos;s Playlist</span>
            <span>💬 TikTok @naomimouymumu</span>
            <span>🎁 TOP-1919 @top1919s</span>
          </div>
          <div style={{ fontWeight: 800, color: "#ff4d94" }}>
            vj-dolly.vercel.app
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
