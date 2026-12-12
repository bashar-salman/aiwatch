#!/usr/bin/env node
/*
 * Generate README screenshots and the GitHub social preview.
 *
 * Requires a production build (`npm run build`). Starts `vite preview` on a
 * spare port, captures the main routes in English and Arabic, then rasterizes
 * docs/social-preview.svg to public/social-preview.png so link previews can
 * fetch it from the deployed site.
 *
 * Usage: npm run screenshots
 */
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const OUT = path.join(ROOT, "docs", "screenshots");
const PORT = 4192;
const BASE = `http://127.0.0.1:${PORT}`;
const VIEWPORT = { width: 1440, height: 900 };

if (!existsSync(DIST)) {
  console.error("error: dist/ is missing. Run `npm run build` first.");
  process.exit(1);
}

await mkdir(OUT, { recursive: true });

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const server = spawn(
  npx,
  ["--no-install", "vite", "preview", "--port", String(PORT), "--strictPort"],
  { cwd: ROOT, stdio: "ignore" },
);

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(BASE);
      if (response.ok) return;
    } catch {
      /* not ready yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`preview server did not start on ${BASE}`);
}

const routes = [
  { path: "/", name: "home" },
  { path: "/models", name: "models" },
  { path: "/models/cyber", name: "security" },
  { path: "/agents", name: "agents" },
  { path: "/tools", name: "tools" },
  { path: "/projects", name: "projects" },
  { path: "/news", name: "news" },
  { path: "/fit", name: "fit" },
  { path: "/compare?ids=qwen-qwen3-32b,meta-llama-3-3-70b", name: "compare" },
  { path: "/alerts", name: "alerts" },
  { path: "/sources", name: "coverage", scrollTo: ".coverage-card" },
];

let browser;
try {
  await waitForServer();
  browser = await chromium.launch();

  const capture = async (locale, pages) => {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      locale,
      colorScheme: "dark",
      reducedMotion: "reduce",
    });
    for (const { path: route, name, scrollTo } of pages) {
      const page = await context.newPage();
      await page.goto(`${BASE}/#${route}`, { waitUntil: "networkidle" });
      await page.locator("main h1").first().waitFor({ timeout: 20_000 });
      await page.evaluate("document.fonts.ready");
      if (scrollTo) {
        await page.locator(scrollTo).first().scrollIntoViewIfNeeded();
        await page.mouse.wheel(0, -96);
      }
      await page.waitForTimeout(400);
      const file = path.join(OUT, `${name}.png`);
      await page.screenshot({ path: file });
      console.log(`✓ ${path.relative(ROOT, file)}`);
      await page.close();
    }
    await context.close();
  };

  await capture("en-US", routes);
  await capture("ar", [
    { path: "/", name: "home-ar" },
    { path: "/agents", name: "agents-ar" },
    { path: "/fit", name: "fit-ar" },
    { path: "/sources", name: "sources-ar", scrollTo: ".coverage-card" },
  ]);

  const preview = path.join(ROOT, "docs", "social-preview.svg");
  if (existsSync(preview)) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
    await page.goto(pathToFileURL(preview).href);
    await page.screenshot({ path: path.join(ROOT, "public", "social-preview.png") });
    console.log("✓ public/social-preview.png");
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}
