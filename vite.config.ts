import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { APP_DESCRIPTION, APP_NAME, THEME_COLOR } from "./src/app/brand.ts";
import { RELEASES } from "./src/app/releases.ts";
import { mockSheetApi } from "./vite-plugins/mockSheetApi.ts";
import { pagesFallback } from "./vite-plugins/pagesFallback.ts";
import { versionFile } from "./vite-plugins/versionFile.ts";

const APP_PORT = 8797;
const MOCK_API_PORT = APP_PORT + 1;
const fromRoot = (p: string) => fileURLToPath(new URL(p, import.meta.url));
/** Different on every deploy (the commit on GitHub, the time locally), so running apps can
 * tell a new build is out even when no release entry was added. */
const BUILD_ID = process.env.GITHUB_SHA?.slice(0, 12) || Date.now().toString(36);

export default defineConfig({
  // GitHub Pages serves the app from /<repo>/; the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? "/",
  // The version is the newest entry of src/app/releases.ts.
  define: { __APP_VERSION__: JSON.stringify(RELEASES[0].version), __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [
    react(),
    ...(process.env.VITEST ? [] : [mockSheetApi({ port: MOCK_API_PORT, codePath: fromRoot("./apps-script/Code.gs") })]),
    pagesFallback({ appName: APP_NAME, description: APP_DESCRIPTION, themeColor: THEME_COLOR }),
    versionFile({ build: BUILD_ID, releases: RELEASES }),
  ],
  server: { port: APP_PORT, strictPort: true },
  preview: { port: APP_PORT, strictPort: true },
});
