/* Emits version.json next to index.html: this build's id plus the latest release notes
 * (src/app/releases.ts). Running apps fetch it to notice a new deploy and say what's new. */
import type { Plugin } from "vite";
import type { Release, VersionInfo } from "../src/app/releases.ts";

/** How many releases version.json carries: enough for someone a few updates behind. */
const KEEP = 10;

export function versionFile({ build, releases }: { build: string; releases: Release[] }): Plugin {
  return {
    name: "rental-version-file",
    apply: "build",
    generateBundle() {
      const info: VersionInfo = { build, version: releases[0].version, releases: releases.slice(0, KEEP) };
      this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify(info) });
    },
  };
}
