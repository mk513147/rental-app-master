import fs from "node:fs";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { APP_DESCRIPTION, APP_NAME, THEME_COLOR } from "./src/app/brand.ts";
import { mockSheetApi } from "./vite-plugins/mockSheetApi.ts";
import { pagesFallback } from "./vite-plugins/pagesFallback.ts";

const APP_PORT = 8797;
const MOCK_API_PORT = APP_PORT + 1;
const fromRoot = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const { version } = JSON.parse(fs.readFileSync(fromRoot("./package.json"), "utf8")) as { version: string };

export default defineConfig({
  // GitHub Pages serves the app from /<repo>/; the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? "/",
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    ...(process.env.VITEST ? [] : [mockSheetApi({ port: MOCK_API_PORT, codePath: fromRoot("./apps-script/Code.gs") })]),
    pagesFallback({ appName: APP_NAME, description: APP_DESCRIPTION, themeColor: THEME_COLOR }),
  ],
  server: { port: APP_PORT, strictPort: true },
  preview: { port: APP_PORT, strictPort: true },
});
