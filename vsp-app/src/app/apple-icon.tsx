import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1f6f4a" }}>
        <svg width="120" height="120" viewBox="0 0 64 64">
          <path d="M32 52V30" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          <path d="M32 34c0-9 6-15 16-15 0 10-6 15-16 15Z" fill="#fff" />
          <path d="M32 30c0-7-5-12-13-12 0 8 5 12 13 12Z" fill="#ffd166" />
        </svg>
      </div>
    ),
    size,
  );
}
