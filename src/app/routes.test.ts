import { describe, expect, it } from "vitest";
import { parseRoute, routePath, type Route } from "./routes";

describe("routes", () => {
  it.each<[string, Route]>([
    ["/", { name: "home" }],
    ["/rooms", { name: "rooms" }],
    ["/rooms/R1", { name: "room", id: "R1" }],
    ["/history", { name: "history" }],
    ["/history/S10/", { name: "historyStay", id: "S10" }],
    ["/settings", { name: "settings" }],
    ["/connect", { name: "connect" }],
    ["/join", { name: "join" }],
    ["/import", { name: "import" }],
    ["/j", { name: "join" }],
    ["/i", { name: "import" }],
    ["/open", { name: "open" }],
    ["/rooms/R1/extra", { name: "notFound" }],
  ])("%s", (path, route) => {
    expect(parseRoute(path, "/")).toEqual(route);
  });

  it("works under a GitHub Pages base path and round-trips", () => {
    expect(parseRoute("/rental-app/rooms/R2", "/rental-app/")).toEqual({ name: "room", id: "R2" });
    const route: Route = { name: "historyStay", id: "S 1" };
    expect(parseRoute("/" + routePath(route), "/")).toEqual(route);
  });
});
