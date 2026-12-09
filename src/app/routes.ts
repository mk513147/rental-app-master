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
  if (first === "join" && !second) return { name: "join" };
  if (first === "import" && !second) return { name: "import" };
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
    case "join": return "join";
    case "import": return "import";
    case "open": return "open";
    default: return "";
  }
}
