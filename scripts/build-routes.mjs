/*
 * Static route shells for the website build.
 *
 * Vite emits one index.html. Real paths such as /agents only get indexed (and
 * only return HTTP 200) when a file exists at that path, so this script writes
 * a copy of the shell per route with its own title, description and canonical
 * URL, plus 404.html and a sitemap. It runs only when VITE_SITE_URL is set, so
 * the packaged builds and local builds are untouched.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const rawSite = (process.env.VITE_SITE_URL || "").trim();
if (!rawSite) {
  console.log("build-routes: VITE_SITE_URL not set — skipping static route shells.");
  process.exit(0);
}
const SITE = rawSite.endsWith("/") ? rawSite : `${rawSite}/`;

const DIST = path.resolve("dist");
const SHELL = readFileSync(path.join(DIST, "index.html"), "utf8");

const routes = [
  {
    path: "/",
    title: "AIWatch — AI change intelligence & hardware fit",
    description:
      "Track AI model changes, prices, tools and security advisories, and know what runs on your exact machine. Bilingual English / Arabic, offline-first, no telemetry.",
  },
  {
    path: "/models",
    title: "AI model registry",
    description:
      "A curated registry of open-weight and hosted AI models with context windows, licences, prices and benchmark data.",
  },
  {
    path: "/models/local",
    title: "Open-weight models that run locally",
    description:
      "Open-weight AI releases with Q4_K_M sizes, runtimes, and copy-ready Ollama and Hugging Face commands.",
  },
  {
    path: "/models/quantized",
    title: "Quantized model artifacts",
    description:
      "Compare GGUF, MLX, AWQ, GPTQ and FP8 artifacts by size, quality delta and the runtime that supports them.",
  },
  {
    path: "/models/cyber",
    title: "AI security models, tools and agents",
    description:
      "Cybersecurity models, scanning tools, benchmarks and authorised red-team agents for AI systems.",
  },
  {
    path: "/agents",
    title: "AI agents directory",
    description:
      "Coding, browser, computer-use, multi-agent and security agents, described by planning, memory, tools and deployment.",
  },
  {
    path: "/tools",
    title: "AI tools directory",
    description:
      "Local runtimes, retrieval platforms, chat front-ends, serving infrastructure and MLOps tools with licences and source links.",
  },
  {
    path: "/projects",
    title: "Open-source AI projects",
    description:
      "The repositories behind local inference, agents, retrieval, MCP and AI security — curated, with no invented star counts.",
  },
  {
    path: "/news",
    title: "AI newsroom",
    description:
      "Headlines from tracked sources and the live snapshot, newest first, with search and per-source filters.",
  },
  {
    path: "/fit",
    title: "Hardware fit calculator",
    description:
      "Enter CPU, RAM, GPU or unified memory, quantization and workload to get a defensible answer for what runs, and how fast.",
  },
  {
    path: "/hardware",
    title: "Hardware catalog",
    description:
      "Reference devices with memory, bandwidth and presets used by the fit engine, from laptops to servers.",
  },
  {
    path: "/compare",
    title: "Compare AI models",
    description:
      "Put two to four models side by side: context, licence, price, memory, speed and capability differences.",
  },
  {
    path: "/watchlist",
    title: "Watchlist and change timeline",
    description:
      "Follow models and see releases, price moves, benchmark updates and deprecations in one chronological feed.",
  },
  {
    path: "/sources",
    title: "Sources and measurement coverage",
    description:
      "The model hubs, code, benchmarks, news, hardware and security sources behind AIWatch, with measurement coverage and gaps.",
  },
  {
    path: "/alerts",
    title: "Change alerts",
    description:
      "New models, stories, tool releases and security advisories since the last sync, with unread counts and filters.",
  },
  {
    path: "/about",
    title: "About AIWatch",
    description:
      "Founder, methodology, data notice and downloadable English and Arabic user guides. MIT licensed, no accounts and no telemetry.",
  },
  {
    path: "/settings",
    title: "Settings",
    description:
      "Language, theme, offline behaviour, export, import and reset. Everything stays in your browser.",
  },
];

// Model detail pages come from the curated registry; the regex keeps this
// script dependency-free (it runs after tsc, outside the app bundle).
const modelsSource = readFileSync(path.resolve("src/data/models.ts"), "utf8");
const modelRoute = /slug:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*vendor:\s*"([^"]+)"/g;
for (const match of modelsSource.matchAll(modelRoute)) {
  const [, slug, name, vendor] = match;
  routes.push({
    path: `/models/${slug}`,
    title: `${name} — context, licence and hardware fit`,
    description: `${name} by ${vendor}: context window, licence, quantized sizes and which local hardware runs it.`,
  });
}

const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function replaceTag(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`build-routes: pattern not found: ${pattern}`);
  return html.replace(pattern, replacement);
}

function render(route, { noindex = false } = {}) {
  const url = new URL(route.path.slice(1), SITE).href;
  const title = escape(route.title);
  const description = escape(route.description);
  let html = SHELL;
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
  html = replaceTag(
    html,
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta\n      name="description"\n      content="${description}"\n    />`,
  );
  html = replaceTag(
    html,
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${url}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="robots"[\s\S]*?\/>/,
    `<meta name="robots" content="${noindex ? "noindex,follow" : "index,follow"}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${title}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta\n      property="og:description"\n      content="${description}"\n    />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${url}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${title}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta\n      name="twitter:description"\n      content="${description}"\n    />`,
  );
  return html;
}

let written = 0;
for (const route of routes) {
  if (route.path === "/") continue;
  const dir = path.join(DIST, route.path.slice(1));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "index.html"), render(route));
  written += 1;
}

const notFound = render(
  {
    path: "/404.html",
    title: "Page not found — AIWatch",
    description:
      "That page does not exist. Open AIWatch to browse models, agents, tools and hardware fit.",
  },
  { noindex: true },
);
writeFileSync(path.join(DIST, "404.html"), notFound);

const today = new Date().toISOString().slice(0, 10);
const urls = routes
  .map((route) => {
    const loc = new URL(route.path.slice(1), SITE).href;
    const priority = route.path === "/" ? "1.0" : route.path.startsWith("/models/") ? "0.6" : "0.8";
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${route.path === "/" ? "daily" : "weekly"}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
  })
  .join("\n");
writeFileSync(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);

if (!existsSync(path.join(DIST, "robots.txt"))) {
  throw new Error("build-routes: robots.txt is missing from dist");
}

console.log(
  `build-routes: wrote ${written} route shells, 404.html and sitemap.xml (${routes.length} URLs).`,
);
