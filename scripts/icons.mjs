// Renders icons/logo*.svg into the PNG sizes the web app manifest and Android need.
// Run: npm run icons
import fs from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const OUT = new URL("../public/icons/", import.meta.url);
fs.mkdirSync(OUT, { recursive: true });

const jobs = [
  ["logo.svg", "icon-192.png", 192],
  ["logo.svg", "icon-512.png", 512],
  ["logo-maskable.svg", "maskable-512.png", 512],
  ["logo-maskable.svg", "apple-touch-icon.png", 180],
  ["logo.svg", "favicon-48.png", 48],
];

for (const [src, out, size] of jobs) {
  const svg = fs.readFileSync(new URL(`../icons/${src}`, import.meta.url), "utf8");
  const png = new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();
  fs.writeFileSync(new URL(out, OUT), png);
  console.log(out, size);
}
fs.copyFileSync(new URL("../icons/logo.svg", import.meta.url), new URL("icon.svg", OUT));
