import { describe, expect, it } from "vitest";
import { amountDue, billAmounts, lastReading, MAX_RATE, nextBillDefaults, paidVersion, rateTooHigh, readingPending, readingWentDown } from "./billing";
import type { Bill, PaymentStatus, Room } from "./types";

function bill(extra: Partial<Bill>): Bill {
  return {
    BillId: "B1", StayId: "S1", RoomId: "R1", Room: "Room", Month: "2026-11", "Entry date": "2026-11-01",
    Rent: 6000, "Meter reading": null, "Previous reading": null, Rate: null,
    "Rent status": "Paid", "Electric status": "Paid", Note: "", ...extra,
  };
}

const room: Room = { RoomId: "R1", Room: "Room", "Electric rate": 9, "Due day": 5, Status: "Occupied", Notes: "" };

// Small deterministic PRNG so failures reproduce.
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}

describe("billAmounts: examples from the old Excel", () => {
  it.each([
    // Pakka Kuwan Floor-1 Sep 2026: (1156 - 1140) x 10
    [{ "Meter reading": 1156, "Previous reading": 1140, Rate: 10 }, { units: 16, charge: 160, total: 6160 }],
    // first month: no earlier reading
    [{ "Meter reading": 1140, "Previous reading": null, Rate: null }, { units: null, charge: null, total: 6000 }],
    // new meter starting at 0
    [{ "Meter reading": 16, "Previous reading": 0, Rate: 10 }, { units: 16, charge: 160, total: 6160 }],
    // reading not entered yet (0 / blank)
    [{ "Meter reading": 0, "Previous reading": 0, Rate: 9 }, { units: null, charge: null, total: 6000 }],
    [{ "Meter reading": null, "Previous reading": 746, Rate: 9 }, { units: null, charge: null, total: 6000 }],
    // typo: reading went down (History, Nov 2025)
    [{ "Meter reading": 3317, "Previous reading": 4035, Rate: 9 }, { units: null, charge: null, total: 6000 }],
    // no usage
    [{ "Meter reading": 349, "Previous reading": 349, Rate: 8 }, { units: 0, charge: 0, total: 6000 }],
  ])("%o", (input, expected) => {
    expect(billAmounts(bill(input))).toEqual(expected);
  });
});

describe("billAmounts invariants over generated bills", () => {
  const random = rng(42);
  const pickNumber = (max: number) => (random() < 0.15 ? null : Math.floor(random() * max));
  const cases = Array.from({ length: 5000 }, () =>
    bill({ Rent: pickNumber(10000), "Meter reading": pickNumber(5000), "Previous reading": pickNumber(5000), Rate: pickNumber(12) }));

  it("total is always rent plus charge, and never NaN", () => {
    for (const b of cases) {
      const { charge, total } = billAmounts(b);
      expect(Number.isFinite(total)).toBe(true);
      expect(total).toBe((b.Rent ?? 0) + (charge ?? 0));
    }
  });

  it("charge is units times rate, and units are never negative", () => {
    for (const b of cases) {
      const { units, charge } = billAmounts(b);
      if (units !== null) expect(units).toBeGreaterThanOrEqual(0);
      if (charge !== null) expect(charge).toBe(units! * b.Rate!);
      if (units === null || b.Rate === null) expect(charge).toBeNull();
    }
  });

  it("a reading that went down never produces a charge, and is flagged", () => {
    for (const b of cases) {
      if (readingWentDown(b)) expect(billAmounts(b).charge).toBeNull();
    }
  });

  it("amount due is never more than the total and is 0 when nothing is Due", () => {
    const statuses: PaymentStatus[] = ["Paid", "Due", "N/A"];
    for (const b of cases) {
      const withStatus = { ...b, "Rent status": statuses[Math.floor(random() * 3)], "Electric status": statuses[Math.floor(random() * 3)] };
      const due = amountDue(withStatus);
      expect(due).toBeGreaterThanOrEqual(0);
      expect(due).toBeLessThanOrEqual(billAmounts(withStatus).total);
      if (withStatus["Rent status"] !== "Due" && withStatus["Electric status"] !== "Due") expect(due).toBe(0);
    }
  });
});

describe("next bill defaults", () => {
  it("starts at the current month with no electricity for a new stay", () => {
    expect(nextBillDefaults([], room, new Date(2026, 11, 3))).toEqual({ Month: "2026-12", Rent: null, "Previous reading": null, Rate: 9, "Electric status": "N/A" });
  });

  it("follows the latest bill, even when the list is out of order", () => {
    const bills = [
      bill({ Month: "2026-11", Rent: 6500, "Meter reading": 27 }),
      bill({ Month: "2026-09", "Meter reading": 0 }),
      bill({ Month: "2026-10", "Meter reading": 16 }),
    ];
    expect(nextBillDefaults(bills, room)).toEqual({ Month: "2026-12", Rent: 6500, "Previous reading": 27, Rate: 9, "Electric status": "Due" });
  });

  it("uses the last entered reading when the newest month has none", () => {
    expect(lastReading([bill({ Month: "2026-11", "Meter reading": 746 }), bill({ Month: "2026-12", "Meter reading": null })])).toBe(746);
  });

  it("starts from the reading typed on the first bill (from paper records) until the meter is read", () => {
    const first = bill({ Month: "2026-11", "Previous reading": 480, "Meter reading": null });
    expect(lastReading([first])).toBe(480);
    expect(nextBillDefaults([first], room)).toMatchObject({ "Previous reading": 480, "Electric status": "Due" });
    expect(lastReading([first, bill({ Month: "2026-12", "Previous reading": 480, "Meter reading": 530 })])).toBe(530);
  });

  it("rolls over the year", () => {
    expect(nextBillDefaults([bill({ Month: "2026-12" })], room).Month).toBe("2027-01");
  });

  it("skips a room rate no electricity costs (the rent typed in the rate box)", () => {
    const wrongRoom = { ...room, "Electric rate": 2800 };
    expect(nextBillDefaults([bill({ Rate: 8 })], wrongRoom).Rate).toBe(8);
    expect(nextBillDefaults([], wrongRoom).Rate).toBe(null);
  });
});

describe("rateTooHigh", () => {
  it.each([[null, false], [0, false], [9, false], [MAX_RATE, false], [MAX_RATE + 1, true], [2800, true]])("%s → %s", (rate, out) =>
    expect(rateTooHigh(rate)).toBe(out));
});

describe("marking received", () => {
  it("never marks electricity Paid when there is no reading to charge for", () => {
    const unread = bill({ "Previous reading": 746, Rate: 9, "Rent status": "Due", "Electric status": "Due" });
    expect(paidVersion(unread)).toMatchObject({ "Rent status": "Paid", "Electric status": "Due" });
    const read = bill({ "Meter reading": 760, "Previous reading": 746, Rate: 9, "Rent status": "Due", "Electric status": "Due" });
    expect(paidVersion(read)).toMatchObject({ "Rent status": "Paid", "Electric status": "Paid" });
    expect(readingPending(paidVersion(unread))).toBe(true);
    expect(readingPending(paidVersion(read))).toBe(false);
  });
});
