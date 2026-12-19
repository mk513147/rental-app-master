/* Read-only views over RentalData that the screens need. Pure, so they're easy to test. */
import { amountDue, billAmounts, sortBills } from "./billing";
import { compareMonths } from "./months";
import type { Bill, MonthKey, RentalData, Room, Stay, Tenant } from "./types";

export interface StayView {
  stay: Stay;
  tenants: Tenant[];
  /** Oldest first. */
  bills: Bill[];
  due: number;
}

export interface RoomView {
  room: Room;
  active: StayView | null;
  /** This month's bill of the active stay, if one has been added. */
  monthBill: Bill | null;
}

function stayView(stay: Stay, tenants: Tenant[], bills: Bill[]): StayView {
  const own = sortBills(bills.filter((b) => b.StayId === stay.StayId));
  return {
    stay,
    tenants: tenants.filter((t) => t.StayId === stay.StayId).sort((a, b) => (a.Person ?? 0) - (b.Person ?? 0)),
    bills: own,
    due: own.reduce((sum, b) => sum + amountDue(b), 0),
  };
}

export function roomViews(data: RentalData, month: MonthKey): RoomView[] {
  return data.rooms.map((room) => {
    const stay = data.stays.find((s) => s.RoomId === room.RoomId);
    const active = stay ? stayView(stay, data.tenants, data.bills) : null;
    return { room, active, monthBill: active?.bills.find((b) => b.Month === month) ?? null };
  });
}

/** A room's building or floor, tidied ("" when not used). */
export const buildingOf = (room: Room): string => (room.Building ?? "").trim();

/** The buildings/floors in use, in the order they first appear, each spelled as first typed
 * ("block a" and "Block A" are one building). */
export function buildingNames(rooms: Room[]): string[] {
  const seen = new Map<string, string>();
  rooms.forEach((room) => {
    const name = buildingOf(room);
    if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
  });
  return [...seen.values()];
}

export function roomView(data: RentalData, roomId: string, month: MonthKey): RoomView | null {
  return roomViews(data, month).find((v) => v.room.RoomId === roomId) ?? null;
}

export interface Summary {
  occupied: number;
  vacant: number;
  /** Everything still marked Due, across all active stays. */
  totalDue: number;
  /** What this month's bills add up to (rent + electricity). */
  monthTotal: number;
  /** Occupied rooms with no bill for this month yet. */
  missingBills: number;
}

export function summary(views: RoomView[]): Summary {
  return views.reduce<Summary>((s, v) => ({
    occupied: s.occupied + (v.active ? 1 : 0),
    vacant: s.vacant + (v.active ? 0 : 1),
    totalDue: s.totalDue + (v.active?.due ?? 0),
    monthTotal: s.monthTotal + (v.monthBill ? billAmounts(v.monthBill).total : 0),
    missingBills: s.missingBills + (v.active && !v.monthBill ? 1 : 0),
  }), { occupied: 0, vacant: 0, totalDue: 0, monthTotal: 0, missingBills: 0 });
}

/** Past stays, most recently ended first. */
export function historyViews(data: RentalData): StayView[] {
  return data.historyStays
    .map((stay) => stayView(stay, data.historyTenants, data.historyBills))
    .sort((a, b) => compareMonths(b.stay["End month"], a.stay["End month"]));
}

export function historyView(data: RentalData, stayId: string): StayView | null {
  return historyViews(data).find((v) => v.stay.StayId === stayId) ?? null;
}

/** "Asha Kumari, Riya Toppo" */
export function tenantNames(tenants: Tenant[]): string {
  return tenants.map((t) => t.Name).filter(Boolean).join(", ");
}
