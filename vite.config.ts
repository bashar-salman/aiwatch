import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/*
 * Path routing needs absolute asset URLs on the website (the app is served
 * from /aiwatch/), while the packaged builds keep relative URLs. The public
 * host sets VITE_BASE; everything else keeps "./". A <base> element keeps
 * deep links such as /agents working in the packages, where the origin root
 * serves the bundle.
 */
function injectBaseTag(base: string) {
  return {
    name: "aiwatch-base-tag",
    transformIndexHtml(html: string) {
      if (/<base\s/i.test(html)) return html;
      return html.replace(/<head>/i, `<head>\n    <base href="${base}" />`);
    },
  };
}

/*
 * Preload the Latin webfont. The CSS declares it, but the browser only
 * discovers it after the stylesheet paints; preloading starts the request
 * with the document and removes the first-paint reflow that otherwise shows
 * up as layout shift.
 */
function preloadFonts() {
  return {
    name: "aiwatch-preload-fonts",
    transformIndexHtml(html: string, ctx: { bundle?: Record<string, unknown> }) {
      const font = Object.keys(ctx.bundle ?? {}).find((name) =>
        /inter-latin-.*\.woff2$/.test(name),
      );
      if (!font) return html;
      return [
        {
          tag: "link",
          attrs: {
            rel: "preload",
            as: "font",
            type: "font/woff2",
            crossorigin: "",
            href: `./${font}`,
          },
          injectTo: "head" as const,
        },
      ];
    },
  };
}

// Relative base so the same build works on the web, in a .deb install and
// inside the Android WebView (file:///android_asset/www/index.html).
const version = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"))
  .version as string;

const base = process.env.VITE_BASE || "./";

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [react(), preloadFonts(), injectBaseTag(base === "./" ? "/" : base)],
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false,
    target: "es2019",
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
});
