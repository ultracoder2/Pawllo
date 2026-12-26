import { ImageResponse } from "next/og";

// PWA icons generated at runtime (cream paw on deep teal) so the repo
// needs no binary assets. Serves the exact paths the manifest and the
// service worker reference:
//   /icons/icon-192.png, /icons/icon-512.png, /icons/icon-maskable-512.png

const SIZES: Record<string, { size: number; maskable: boolean }> = {
  "icon-192.png": { size: 192, maskable: false },
  "icon-512.png": { size: 512, maskable: false },
  "icon-maskable-512.png": { size: 512, maskable: true },
};

function ellipse(
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string
): React.CSSProperties {
  return {
    position: "absolute",
    left: cx - w / 2,
    top: cy - h / 2,
    width: w,
    height: h,
    borderRadius: "50%",
    background: color,
  };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  const spec = SIZES[file];
  if (!spec) return new Response("not found", { status: 404 });
  const { size, maskable } = spec;
  const scale = size * (maskable ? 0.62 : 0.78);
  const cx = size / 2;
  const cy = size / 2;
  const cream = "#fff7ec";

  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          display: "flex",
          position: "relative",
          background: "#0f5e5c",
          borderRadius: maskable ? 0 : size * 0.22,
        }}
      >
        {/* main pad */}
        <div style={ellipse(cx, cy + 0.1 * scale, 0.46 * scale, 0.36 * scale, cream)} />
        {/* toes */}
        <div style={ellipse(cx - 0.34 * scale, cy - 0.16 * scale, 0.17 * scale, 0.24 * scale, cream)} />
        <div style={ellipse(cx - 0.12 * scale, cy - 0.3 * scale, 0.18 * scale, 0.26 * scale, cream)} />
        <div style={ellipse(cx + 0.12 * scale, cy - 0.3 * scale, 0.18 * scale, 0.26 * scale, cream)} />
        <div style={ellipse(cx + 0.34 * scale, cy - 0.16 * scale, 0.17 * scale, 0.24 * scale, cream)} />
        {!maskable && (
          <div style={ellipse(size * 0.78, size * 0.16, size * 0.11, size * 0.11, "#ff7a59")} />
        )}
      </div>
    ),
    {
      width: size,
      height: size,
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    }
  );
}
