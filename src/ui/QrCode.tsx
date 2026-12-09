/* A QR code as crisp SVG (for links people scan from the screen). */
import { useMemo } from "react";
import { encode } from "uqr";

export function QrCode({ value, size = 220, label }: { value: string; size?: number; label: string }) {
  const { path, count } = useMemo(() => {
    const qr = encode(value, { ecc: "M", border: 2 });
    let d = "";
    qr.data.forEach((row, y) => row.forEach((on, x) => {
      if (on) d += `M${x} ${y}h1v1h-1z`;
    }));
    return { path: d, count: qr.size };
  }, [value]);
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${count} ${count}`} shapeRendering="crispEdges" style={{ background: "#fff", borderRadius: 12 }}>
      <path d={path} fill="#111" />
    </svg>
  );
}

/** Draws a QR code on a canvas (for bill pictures). */
export function drawQr(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number): void {
  const qr = encode(value, { ecc: "M", border: 1 });
  const cell = size / qr.size;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = "#111111";
  qr.data.forEach((row, r) => row.forEach((on, c) => {
    if (on) ctx.fillRect(Math.floor(x + c * cell), Math.floor(y + r * cell), Math.ceil(cell), Math.ceil(cell));
  }));
}
