/* A bill as the tenant gets it: everything the picture and the WhatsApp text show, worked
 * out once. Pure, so it is tested without a browser. */
import { amountDue, amountReceived, billAmounts, sortBills } from "../../data/billing";
import type { Bill, Profile, Stay, Tenant } from "../../data/types";
import type { I18n } from "../../i18n/language";
import { formatMoney } from "../../lib/format";

export interface BillShare {
  property: string;
  address: string;
  ownerName: string;
  ownerPhone: string;
  upiId: string;
  room: string;
  tenants: string;
  month: string;
  rent: number;
  previous: number | null;
  reading: number | null;
  units: number | null;
  rate: number | null;
  charge: number | null;
  billTotal: number;
  /** Already received on this bill while some of it is still owed (a part payment, or rent
   * paid without the electricity); 0 otherwise. */
  received: number;
  /** Still owed on this bill. */
  thisDue: number;
  /** Earlier months of the same stay still owed. */
  earlier: { month: string; amount: number }[];
  /** Everything owed, this bill and earlier. */
  toPay: number;
  /** "2 Dec 2026", or "" without a due day. */
  dueDate: string;
  /** Nothing left to pay on this bill. */
  paid: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function billShare(bill: Bill, stay: Pick<Stay, "Due day">, stayBills: Bill[], tenants: Tenant[], profile: Profile, room: string, i18n: Pick<I18n, "month" | "t">): BillShare {
  const { units, charge, total } = billAmounts(bill);
  const thisDue = amountDue(bill);
  const earlier = sortBills(stayBills)
    .filter((b) => b.BillId !== bill.BillId && b.Month < bill.Month && amountDue(b) > 0)
    .map((b) => ({ month: i18n.month(b.Month), amount: amountDue(b) }));
  const [year, month] = bill.Month.split("-").map(Number);
  const day = stay["Due day"];
  return {
    property: profile.propertyName,
    address: profile.address,
    ownerName: profile.ownerName,
    ownerPhone: profile.ownerPhone,
    upiId: profile.upiId,
    room,
    tenants: tenants.map((t) => t.Name).filter(Boolean).join(", "),
    month: i18n.month(bill.Month),
    rent: bill.Rent ?? 0,
    previous: bill["Previous reading"],
    reading: bill["Meter reading"],
    units: units === null ? null : round2(units),
    rate: bill.Rate,
    charge,
    billTotal: total,
    received: thisDue > 0 ? amountReceived(bill).total : 0,
    thisDue,
    earlier,
    toPay: thisDue + earlier.reduce((s, e) => s + e.amount, 0),
    dueDate: day ? `${day} ${i18n.t.monthNames[month - 1]} ${year}` : "",
    paid: thisDue === 0,
  };
}

/** A UPI payment link (opens any UPI app; also what the QR code holds). */
export function upiLink(share: BillShare, note: string): string | null {
  if (!share.upiId || share.toPay <= 0) return null;
  const params = new URLSearchParams({ pa: share.upiId, pn: share.ownerName || share.property || "Owner", am: String(share.toPay), cu: "INR", tn: note.slice(0, 50) });
  return `upi://pay?${params.toString().replace(/\+/g, "%20")}`;
}

/** The bill as a WhatsApp message (*bold* is WhatsApp's bold). */
export function billText(share: BillShare, { t }: Pick<I18n, "t">): string {
  const s = t.billShare;
  const lines = [
    `*${share.property || s.heading}*${share.property ? ` · ${share.paid ? s.receiptHeading : s.heading}` : ""}`,
    `${s.room}: ${share.room} · ${share.month}`,
    `${s.rent}: ${formatMoney(share.rent)}`,
  ];
  if (share.charge !== null && share.units !== null) {
    lines.push(`${s.electricity}: ${s.unitsLine(share.units, share.previous ?? 0, share.reading ?? 0)} × ${formatMoney(share.rate ?? 0)} = ${formatMoney(share.charge)}`);
  }
  lines.push(`${s.billTotal}: ${formatMoney(share.billTotal)}`);
  if (share.received > 0) lines.push(`${s.received}: −${formatMoney(share.received)}`);
  share.earlier.forEach((e) => lines.push(`${s.earlier} (${e.month}): ${formatMoney(e.amount)}`));
  if (share.toPay > 0) {
    lines.push("", `*${s.toPay}: ${formatMoney(share.toPay)}*${share.dueDate && !share.paid ? ` · ${s.dueBy(share.dueDate)}` : ""}`);
    if (share.upiId) lines.push(`${s.payUpi}: ${share.upiId}`);
  } else {
    lines.push("", `*${s.paidInFull}*`);
  }
  lines.push(s.thanks);
  return lines.join("\n");
}
