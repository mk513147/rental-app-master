import { describe, expect, it } from "vitest";
import { formatMonthWith } from "../../data/months";
import { EMPTY_PROFILE, type Bill, type Tenant } from "../../data/types";
import { en } from "../../i18n/strings";
import { billShare, billText, upiLink } from "./billShare";

const i18n = { t: en, month: (m: string) => formatMonthWith(m, en.monthNames) };
const bill = (id: string, month: string, extra: Partial<Bill> = {}): Bill => ({
  BillId: id, StayId: "S1", RoomId: "R1", Room: "Room A", Month: month, "Entry date": "", Rent: 6000, "Meter reading": 1586, "Previous reading": 1520,
  Rate: 9, "Rent status": "Due", "Electric status": "Due", Note: "", ...extra,
});
const tenants = [{ Name: "Asha Kumari" }, { Name: "Riya Toppo" }] as Tenant[];
const profile = { ...EMPTY_PROFILE, propertyName: "Sharma Niwas", ownerName: "R. Sharma", upiId: "sharma@okbank" };

describe("bill to send", () => {
  it("adds earlier dues and works out the due date", () => {
    const bills = [bill("B1", "2026-11", { "Electric status": "Paid" }), bill("B2", "2026-12")];
    const share = billShare(bills[1], { "Due day": 5 }, bills, tenants, profile, "Room A", i18n);
    expect(share).toMatchObject({ units: 66, charge: 594, billTotal: 6594, thisDue: 6594, toPay: 12594, dueDate: "5 Dec 2026", paid: false, tenants: "Asha Kumari, Riya Toppo" });
    expect(share.earlier).toEqual([{ month: "Nov 2026", amount: 6000 }]);
  });

  it("writes a WhatsApp message with readings, total and UPI", () => {
    const b = bill("B2", "2026-12");
    const text = billText(billShare(b, { "Due day": 5 }, [b], tenants, profile, "Room A", i18n), i18n);
    expect(text).toContain("*Sharma Niwas* · Rent bill");
    expect(text).toContain("Electricity: 66 units (1520 → 1586) × ₹9 = ₹594");
    expect(text).toContain("*To pay: ₹6,594* · by 5 Dec 2026");
    expect(text).toContain("Pay by UPI: sharma@okbank");
  });

  it("shows a part payment and asks only for the balance", () => {
    const b = bill("B2", "2026-12", { "Part paid": 4000 });
    const share = billShare(b, { "Due day": 5 }, [b], tenants, profile, "Room A", i18n);
    expect(share).toMatchObject({ billTotal: 6594, received: 4000, thisDue: 2594, toPay: 2594, paid: false });
    const text = billText(share, i18n);
    expect(text).toContain("Received: −₹4,000");
    expect(text).toContain("*To pay: ₹2,594*");
  });

  it("makes a receipt for a paid bill and no payment link", () => {
    const b = bill("B2", "2026-12", { "Rent status": "Paid", "Electric status": "Paid" });
    const share = billShare(b, { "Due day": 5 }, [b], tenants, profile, "Room A", i18n);
    expect(share.paid).toBe(true);
    expect(billText(share, i18n)).toContain("*Paid in full*");
    expect(upiLink(share, "x")).toBeNull();
  });

  it("puts the amount and payee in the UPI link", () => {
    const b = bill("B2", "2026-12");
    const link = upiLink(billShare(b, { "Due day": 5 }, [b], tenants, profile, "Room A", i18n), "Rent Room A Dec 2026")!;
    expect(link.startsWith("upi://pay?")).toBe(true);
    const params = new URLSearchParams(link.slice("upi://pay?".length));
    expect(params.get("pa")).toBe("sharma@okbank");
    expect(params.get("am")).toBe("6594");
    expect(params.get("pn")).toBe("R. Sharma");
    expect(link).not.toContain("+");
  });
});
