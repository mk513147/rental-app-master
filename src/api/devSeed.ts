/* Made-up data for dev builds without Google keys (and the tests): five rooms, four
 * occupied, one past stay in History. Built through the engine's own actions, so seeding
 * also exercises the rules. Never put real tenant data here: this repo may be public. */
import type { Action } from "./actions";
import type { RentalData } from "../data/types";

type Call = (action: Action) => RentalData;

const ROOMS = [
  { Room: "Front Floor-1", "Electric rate": 9, "Due day": 2 },
  { Room: "Front Floor-2", "Electric rate": 9, "Due day": 1 },
  { Room: "Single Room", "Electric rate": 8, "Due day": 27 },
  { Room: "Back Floor-1", "Electric rate": 10, "Due day": 25 },
  { Room: "Back Floor-2", "Electric rate": 8, "Due day": 6 },
];

const PEOPLE = [
  ["Asha Kumari", "Riya Toppo"], ["Meena Lakra"], ["Kavita Oraon", "Nisha Tirkey"], ["Ravi Munda", "Sunil Kujur"], ["Old Tenant One", "Old Tenant Two"],
];

function monthsBack(count: number, now: Date): string[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

function phone(seed: number): string {
  return "9" + String(100000000 + seed * 7919).slice(0, 9);
}

export function seedDemo(call: Call, now = new Date()): void {
  call({ action: "saveProfile", profile: { propertyName: "Demo Niwas", ownerName: "Demo Owner", ownerPhone: "9800000000", upiId: "demo@upi", address: "Ranchi, Jharkhand" } });
  ROOMS.forEach((room) => call({ action: "saveRoom", room: { ...room, Status: "Vacant", Notes: "" } }));
  const stayOf = (roomId: string) => call({ action: "load" }).stays.find((s) => s.RoomId === roomId)!.StayId;
  const start = (roomIndex: number, people: string[], months: string[], deposit: number | null = null) =>
    call({
      action: "startStay",
      stay: { RoomId: `R${roomIndex + 1}`, "Due day": ROOMS[roomIndex]["Due day"], "Start month": months[0], Deposit: deposit },
      tenants: people.map((Name, i) => ({ Name, Phone: phone(roomIndex * 10 + i), City: "Ranchi, Jharkhand", Purpose: "Study" })),
    });
  const addBills = (stayId: string, months: string[], rent: number, rate: number, startReading: number, lastDue: boolean) => {
    let previous: number | null = null;
    let reading = startReading;
    months.forEach((Month, i) => {
      const due = lastDue && i === months.length - 1;
      call({
        action: "saveBill",
        bill: {
          StayId: stayId, Month, Rent: rent, "Meter reading": reading, "Previous reading": previous, Rate: previous === null ? null : rate,
          "Rent status": due ? "Due" : "Paid", "Electric status": previous === null ? "N/A" : due ? "Due" : "Paid", Note: "",
        },
      });
      previous = reading;
      reading += 8 + ((i * 7) % 23);
    });
  };

  // A past stay in Back Floor-2, moved to History.
  const old = monthsBack(14, now).slice(0, 6);
  start(4, PEOPLE[4], old, 10000);
  addBills(stayOf("R5"), old, 6000, 8, 3040, false);
  call({ action: "moveToHistory", stayId: stayOf("R5"), endMonth: old[old.length - 1], depositStatus: "Returned" });

  const recent = monthsBack(6, now);
  [0, 1, 2, 3].forEach((i) => {
    const months = recent.slice(i === 1 ? 3 : 0);
    start(i, PEOPLE[i], months, [12000, 6000, null, 13000][i]);
    addBills(stayOf(`R${i + 1}`), months, [6000, 6000, 3800, 6500][i], ROOMS[i]["Electric rate"], 400 + i * 900, i !== 2);
  });
}
