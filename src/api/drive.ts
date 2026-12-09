/* Google Drive: who is signed in, what they may do with the Sheet, who it is shared with
 * (the app's "People"), backup copies, and Google's file picker for opening a Sheet the app
 * didn't create (an existing one, or one a family member shared). */
import { GOOGLE_API_KEY, GOOGLE_APP_ID } from "../app/googleConfig";
import type { Role } from "../data/types";
import { ApiError } from "./errors";
import type { Account } from "./google";
import { getToken, googleFetch, loadScript } from "./google";

const DRIVE = "https://www.googleapis.com/drive/v3";

export async function whoAmI(): Promise<Account> {
  const about = await googleFetch<{ user?: { displayName?: string; emailAddress?: string } }>(`${DRIVE}/about?fields=user(displayName,emailAddress)`);
  const email = about.user?.emailAddress ?? "";
  return { email, name: about.user?.displayName || email.split("@")[0] || "" };
}

export interface SheetFile {
  id: string;
  name: string;
  role: Role;
}

/** The Sheet's name and what the signed-in person may do with it. */
export async function sheetFile(id: string): Promise<SheetFile> {
  const file = await googleFetch<{ id: string; name: string; ownedByMe?: boolean; trashed?: boolean; capabilities?: { canEdit?: boolean } }>(
    `${DRIVE}/files/${id}?fields=id,name,ownedByMe,trashed,capabilities(canEdit)&supportsAllDrives=true`);
  if (file.trashed) throw new ApiError("sheet_missing");
  return { id: file.id, name: file.name, role: file.ownedByMe ? "Owner" : file.capabilities?.canEdit ? "Editor" : "Viewer" };
}

export const sheetUrl = (id: string) => `https://docs.google.com/spreadsheets/d/${id}/edit`;

/* ---------- people (who the Sheet is shared with) ---------- */

export type ShareRole = "writer" | "reader";

export interface Person {
  permissionId: string;
  email: string;
  name: string;
  role: "owner" | ShareRole | "commenter";
}

export async function listPeople(id: string): Promise<Person[]> {
  const reply = await googleFetch<{ permissions?: { id: string; type: string; role: string; emailAddress?: string; displayName?: string }[] }>(
    `${DRIVE}/files/${id}/permissions?fields=permissions(id,type,role,emailAddress,displayName)&supportsAllDrives=true`);
  return (reply.permissions ?? [])
    .filter((p) => p.type === "user" && p.emailAddress)
    .map((p) => ({ permissionId: p.id, email: p.emailAddress!, name: p.displayName || p.emailAddress!, role: p.role as Person["role"] }));
}

/** Shares the Sheet with a Google account. Google emails them a note with `message`. */
export async function sharePerson(id: string, email: string, role: ShareRole, message: string): Promise<void> {
  const params = new URLSearchParams({ sendNotificationEmail: "true", emailMessage: message, supportsAllDrives: "true" });
  await googleFetch(`${DRIVE}/files/${id}/permissions?${params}`, { method: "POST", body: JSON.stringify({ type: "user", role, emailAddress: email.trim() }) });
}

export async function changePersonRole(id: string, permissionId: string, role: ShareRole): Promise<void> {
  await googleFetch(`${DRIVE}/files/${id}/permissions/${permissionId}?supportsAllDrives=true`, { method: "PATCH", body: JSON.stringify({ role }) });
}

export async function removePerson(id: string, permissionId: string): Promise<void> {
  await googleFetch(`${DRIVE}/files/${id}/permissions/${permissionId}?supportsAllDrives=true`, { method: "DELETE" });
}

/** A copy of the whole spreadsheet in the person's Drive. Returns the copy's id. */
export async function backupCopy(id: string, name: string): Promise<string> {
  const copy = await googleFetch<{ id: string }>(`${DRIVE}/files/${id}/copy?supportsAllDrives=true`, { method: "POST", body: JSON.stringify({ name }) });
  return copy.id;
}

/* ---------- Google's file picker ---------- */

interface PickerDoc {
  id: string;
  name: string;
}
interface PickerData {
  action: string;
  docs?: PickerDoc[];
}
interface PickerView {
  setMode(mode: unknown): PickerView;
  setFileIds(ids: string): PickerView;
  setIncludeFolders(include: boolean): PickerView;
}
interface PickerBuilder {
  addView(view: PickerView): PickerBuilder;
  setOAuthToken(token: string): PickerBuilder;
  setDeveloperKey(key: string): PickerBuilder;
  setAppId(id: string): PickerBuilder;
  setTitle(title: string): PickerBuilder;
  setCallback(cb: (data: PickerData) => void): PickerBuilder;
  build(): { setVisible(visible: boolean): void };
}
interface PickerApi {
  DocsView: new (viewId: unknown) => PickerView;
  ViewId: { SPREADSHEETS: unknown };
  DocsViewMode: { LIST: unknown };
  PickerBuilder: new () => PickerBuilder;
  Action: { PICKED: string; CANCEL: string };
}
declare global {
  interface Window {
    gapi?: { load(name: string, cb: () => void): void };
    google?: { picker?: PickerApi };
  }
}

/** Opens Google's picker on the person's spreadsheets (only `fileId` when given, e.g. from a
 * family member's invite link). Picking one gives this app access to it. Resolves null on
 * cancel. */
export async function pickSpreadsheet(title: string, fileId?: string): Promise<PickerDoc | null> {
  await loadScript("https://apis.google.com/js/api.js");
  await new Promise<void>((resolve) => window.gapi!.load("picker", resolve));
  const token = await getToken();
  const api = window.google!.picker!;
  const view = new api.DocsView(api.ViewId.SPREADSHEETS).setMode(api.DocsViewMode.LIST);
  if (fileId) view.setFileIds(fileId);
  return new Promise((resolve) => {
    const builder = new api.PickerBuilder()
      .addView(view)
      .setOAuthToken(token)
      .setTitle(title)
      .setCallback((data) => {
        if (data.action === api.Action.PICKED && data.docs?.[0]) resolve({ id: data.docs[0].id, name: data.docs[0].name });
        else if (data.action === api.Action.CANCEL) resolve(null);
      });
    if (GOOGLE_API_KEY) builder.setDeveloperKey(GOOGLE_API_KEY);
    if (GOOGLE_APP_ID) builder.setAppId(GOOGLE_APP_ID);
    builder.build().setVisible(true);
  });
}
