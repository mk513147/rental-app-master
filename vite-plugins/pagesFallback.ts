/* Build-time pieces of the app shell:
 * - fills %APP_NAME% / %APP_DESCRIPTION% / %THEME_COLOR% in index.html from src/app/brand.ts
 * - emits 404.html as a copy of index.html, so GitHub Pages serves the app for any path
 *   (a reload on /rooms/R1 would otherwise hit GitHub's own 404 page)
 */
import type { Plugin } from "vite";

interface Options {
  appName: string;
  description: string;
  themeColor: string;
}

export function pagesFallback(options: Options): Plugin {
  return {
    name: "rental-pages-fallback",
    transformIndexHtml(html) {
      return html
        .replaceAll("%APP_NAME%", options.appName)
        .replaceAll("%APP_DESCRIPTION%", options.description)
        .replaceAll("%THEME_COLOR%", options.themeColor);
    },
    enforce: "post",
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const index = bundle["index.html"];
        if (index?.type !== "asset") throw new Error("pagesFallback: index.html missing from the bundle");
        this.emitFile({ type: "asset", fileName: "404.html", source: index.source });
      },
    },
  };
}
