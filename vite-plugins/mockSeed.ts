/* Made-up data for the dev mock: five rooms, four occupied, one past stay in History.
 * Built through the script's own actions, so seeding also exercises Code.gs.
 * Never put real tenant data here: this repo may be public.
 */
type Call = (action: string, payload: Record<string, unknown>) => { ok: boolean; error?: string; data?: { stays: { StayId: string; RoomId: string }[] } };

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

function must(result: ReturnType<Call>) {
  if (!result.ok) throw new Error("Mock seed failed: " + result.error);
  return result.data!;
}

function monthsBack(count: number): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

function addBills(call: Call, stayId: string, months: string[], rent: number, rate: number, startReading: number, lastDue: boolean) {
  let previous: number | null = null;
  let reading = startReading;
  months.forEach((Month, i) => {
    const due = lastDue && i === months.length - 1;
    must(call("saveBill", {
      bill: {
        StayId: stayId, Month, Rent: rent, "Meter reading": reading, "Previous reading": previous,
        Rate: previous === null ? null : rate, "Rent status": due ? "Due" : "Paid",
        "Electric status": previous === null ? "N/A" : due ? "Due" : "Paid", Note: "",
      },
    }));
    previous = reading;
    reading += 8 + ((i * 7) % 23);
  });
}

function phone(seed: number): string {
  return "9" + String(100000000 + seed * 7919).slice(0, 9);
}

/** Dev logins (made-up, local only): username / password. */
export const DEV_USERS = [
  { Username: "owner", Password: "owner123", Name: "Dev Owner", Role: "Owner" },
  { Username: "editor", Password: "editor123", Name: "Dev Editor", Role: "Editor" },
  { Username: "viewer", Password: "viewer123", Name: "Dev Viewer", Role: "Viewer" },
];

export function seedMockSheet(call: Call): void {
  DEV_USERS.forEach((user) => must(call("saveUser", { user })));
  ROOMS.forEach((room) => must(call("saveRoom", { room: { ...room, Status: "Vacant", Notes: "" } })));
  const stayOf = (roomId: string) => must(call("load", {})).stays.find((s) => s.RoomId === roomId)!.StayId;
  const start = (roomIndex: number, people: string[], months: string[], deposit: number | null = null) =>
    must(call("startStay", {
      stay: { RoomId: `R${roomIndex + 1}`, "Due day": ROOMS[roomIndex]["Due day"], "Start month": months[0], Deposit: deposit },
      tenants: people.map((Name, i) => ({ Name, Phone: phone(roomIndex * 10 + i), City: "Ranchi, Jharkhand", Purpose: "Study" })),
    }));

  // Past stay in Back Floor-2, then moved to History.
  const old = monthsBack(14).slice(0, 6);
  start(4, PEOPLE[4], old, 10000);
  addBills(call, stayOf("R5"), old, 6000, 8, 3040, false);
  must(call("moveToHistory", { stayId: stayOf("R5"), endMonth: old[old.length - 1], depositStatus: "Returned" }));

  const recent = monthsBack(6);
  [0, 1, 2, 3].forEach((i) => {
    const months = recent.slice(i === 1 ? 3 : 0);
    start(i, PEOPLE[i], months, [12000, 6000, null, 13000][i]);
    addBills(call, stayOf(`R${i + 1}`), months, [6000, 6000, 3800, 6500][i], ROOMS[i]["Electric rate"], 400 + i * 900, i !== 2);
  });
}
