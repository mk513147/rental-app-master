/* Draws a bill as a picture (PNG) to send on WhatsApp: the house's name, the room and
 * month, rent and electricity with the meter readings, earlier dues, the total to pay and a
 * UPI QR code to pay it, or a PAID stamp. Drawn on a canvas at 2× for sharp text. */
import type { I18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";
import { drawQr } from "../../ui/QrCode";
import { upiLink, type BillShare } from "./billShare";

const W = 1080;
const PAD = 72;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", sans-serif';
const INK = "#0d1324";
const INK_2 = "#4b5468";
const INK_3 = "#868ea3";
const LINE = "#e6e8f0";
const PAID = "#12804a";
const DUE = "#c4302b";

interface Row {
  label: string;
  sub?: string;
  value: string;
  strong?: boolean;
}

function accentColor(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  return value || "#4f46e5";
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + "…").width > max) cut = cut.slice(0, -1);
  return cut + "…";
}

export async function billImage(share: BillShare, { t }: Pick<I18n, "t">): Promise<Blob> {
  const s = t.billShare;
  const rows: Row[] = [{ label: s.rent, value: formatMoney(share.rent) }];
  if (share.charge !== null && share.units !== null) {
    rows.push({ label: s.electricity, sub: `${s.unitsLine(share.units, share.previous ?? 0, share.reading ?? 0)} × ${formatMoney(share.rate ?? 0)}`, value: formatMoney(share.charge) });
  } else if (share.previous !== null && share.reading === null) {
    rows.push({ label: s.electricity, sub: s.readingPending, value: "–" });
  }
  rows.push({ label: s.billTotal, value: formatMoney(share.billTotal), strong: true });
  if (share.received > 0) rows.push({ label: s.received, value: `−${formatMoney(share.received)}` });
  share.earlier.forEach((e) => rows.push({ label: `${s.earlier} · ${e.month}`, value: formatMoney(e.amount) }));

  const upi = upiLink(share, `${s.heading} ${share.room} ${share.month}`);
  const headerH = share.address ? 250 : 210;
  const infoH = share.tenants ? 190 : 140;
  const rowsH = rows.reduce((h, r) => h + (r.sub ? 112 : 84), 0);
  const totalH = 190;
  const upiH = upi ? 380 : 0;
  const footH = 150;
  const H = headerH + infoH + rowsH + totalH + upiH + footH;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const accent = accentColor();
  const right = W - PAD;

  // Page and header band
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, headerH);
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 30px ${FONT}`;
  ctx.globalAlpha = 0.8;
  ctx.fillText((share.paid ? s.receiptHeading : s.heading).toUpperCase(), PAD, 88);
  ctx.globalAlpha = 1;
  ctx.font = `800 60px ${FONT}`;
  ctx.fillText(fit(ctx, share.property || s.heading, W - PAD * 2), PAD, 160);
  if (share.address) {
    ctx.font = `400 30px ${FONT}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText(fit(ctx, share.address, W - PAD * 2), PAD, 210);
    ctx.globalAlpha = 1;
  }

  // Room, month, tenants
  let y = headerH + 80;
  ctx.fillStyle = INK_3;
  ctx.font = `600 28px ${FONT}`;
  ctx.fillText(s.room.toUpperCase(), PAD, y);
  ctx.textAlign = "right";
  ctx.fillText(s.month.toUpperCase(), right, y);
  ctx.textAlign = "left";
  y += 50;
  ctx.fillStyle = INK;
  ctx.font = `700 42px ${FONT}`;
  ctx.fillText(fit(ctx, share.room, W / 2), PAD, y);
  ctx.textAlign = "right";
  ctx.fillText(share.month, right, y);
  ctx.textAlign = "left";
  if (share.tenants) {
    y += 48;
    ctx.fillStyle = INK_2;
    ctx.font = `400 30px ${FONT}`;
    ctx.fillText(fit(ctx, share.tenants, W - PAD * 2), PAD, y);
  }
  y = headerH + infoH;

  // Lines
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  rows.forEach((row) => {
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    const h = row.sub ? 112 : 84;
    const base = y + (row.sub ? 50 : 54);
    ctx.fillStyle = INK;
    ctx.font = `${row.strong ? 700 : 500} 34px ${FONT}`;
    ctx.fillText(fit(ctx, row.label, W * 0.55), PAD, base);
    ctx.textAlign = "right";
    ctx.fillText(row.value, right, base);
    ctx.textAlign = "left";
    if (row.sub) {
      ctx.fillStyle = INK_3;
      ctx.font = `400 27px ${FONT}`;
      ctx.fillText(fit(ctx, row.sub, W - PAD * 2 - 220), PAD, base + 42);
    }
    y += h;
  });

  // Total to pay, or PAID
  const boxY = y + 24;
  const boxH = totalH - 48;
  ctx.fillStyle = share.toPay > 0 ? "#fdeeee" : "#e8f7ee";
  roundRect(ctx, PAD, boxY, W - PAD * 2, boxH, 28);
  ctx.fill();
  ctx.fillStyle = share.toPay > 0 ? DUE : PAID;
  if (share.toPay > 0) {
    ctx.font = `600 30px ${FONT}`;
    ctx.fillText(s.toPay, PAD + 36, boxY + 56);
    if (share.dueDate && !share.paid) {
      ctx.font = `400 28px ${FONT}`;
      ctx.fillText(s.dueBy(share.dueDate), PAD + 36, boxY + 102);
    }
    ctx.font = `800 64px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText(formatMoney(share.toPay), right - 36, boxY + 94);
    ctx.textAlign = "left";
  } else {
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText(`✓ ${s.paidStamp}`, PAD + 36, boxY + 92);
    ctx.font = `500 30px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText(s.thanks, right - 36, boxY + 88);
    ctx.textAlign = "left";
  }
  y += totalH;

  // UPI
  if (upi) {
    const qr = 280;
    drawQr(ctx, upi, PAD, y + 30, qr);
    ctx.fillStyle = INK;
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText(s.payUpi, PAD + qr + 44, y + 110);
    ctx.fillStyle = INK_2;
    ctx.font = `400 29px ${FONT}`;
    ctx.fillText(fit(ctx, share.upiId, W - PAD * 2 - qr - 44), PAD + qr + 44, y + 160);
    ctx.fillStyle = INK_3;
    ctx.font = `400 26px ${FONT}`;
    wrap(ctx, s.scanToPay, PAD + qr + 44, y + 214, W - PAD * 2 - qr - 44, 36);
    y += upiH;
  }

  // Footer
  ctx.beginPath();
  ctx.moveTo(PAD, y);
  ctx.lineTo(right, y);
  ctx.stroke();
  ctx.fillStyle = INK_2;
  ctx.font = `500 28px ${FONT}`;
  const contact = [share.ownerName, share.ownerPhone].filter(Boolean).join(" · ");
  if (contact) ctx.fillText(fit(ctx, contact, W * 0.6), PAD, y + 70);
  ctx.fillStyle = INK_3;
  ctx.font = `400 24px ${FONT}`;
  ctx.textAlign = "right";
  ctx.fillText(s.madeWith, right, y + 70);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), "image/png"));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lineH: number): void {
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineH;
    } else line = next;
  }
  if (line) ctx.fillText(line, x, y);
}
