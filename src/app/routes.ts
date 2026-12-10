/* URL ↔ screen mapping. Pure, so it can be tested without a browser. */

export type Route =
  | { name: "home" }
  | { name: "rooms" }
  | { name: "room"; id: string }
  | { name: "income" }
  | { name: "history" }
  | { name: "historyStay"; id: string }
  | { name: "settings" }
  | { name: "connect" }
  /** A tenant filling in their details (public: no sign-in). */
  | { name: "join" }
  /** The owner opening a tenant's filled-in form. */
  | { name: "import" }
  /** A family member opening a RentBook shared with them. */
  | { name: "open" }
  | { name: "notFound" };

/** The tenant form page (public, no sign-in), by its address. */
export const isJoinPath = (pathname: string) => /\/(j|join)\/?$/.test(pathname);
/** The page that opens a filled-in form, by its address. */
export const isImportPath = (pathname: string) => /\/(i|import)\/?$/.test(pathname);

export function parseRoute(pathname: string, base: string): Route {
  const path = (pathname.startsWith(base) ? pathname.slice(base.length) : pathname).replace(/^\/+|\/+$/g, "");
  const [first = "", second, ...rest] = path.split("/").map(decodeURIComponent);
  if (rest.length) return { name: "notFound" };
  if (first === "" && !second) return { name: "home" };
  if (first === "rooms") return second ? { name: "room", id: second } : { name: "rooms" };
  if (first === "history") return second ? { name: "historyStay", id: second } : { name: "history" };
  if (first === "income" && !second) return { name: "income" };
  if (first === "settings" && !second) return { name: "settings" };
  if (first === "connect" && !second) return { name: "connect" };
  // j and i: the short paths tenant form links use; join and import: links sent before.
  if ((first === "j" || first === "join") && !second) return { name: "join" };
  if ((first === "i" || first === "import") && !second) return { name: "import" };
  if (first === "open" && !second) return { name: "open" };
  return { name: "notFound" };
}

export function routePath(route: Route): string {
  switch (route.name) {
    case "rooms": return "rooms";
    case "room": return `rooms/${encodeURIComponent(route.id)}`;
    case "income": return "income";
    case "history": return "history";
    case "historyStay": return `history/${encodeURIComponent(route.id)}`;
    case "settings": return "settings";
    case "connect": return "connect";
    case "join": return "j";
    case "import": return "i";
    case "open": return "open";
    default: return "";
  }
}
