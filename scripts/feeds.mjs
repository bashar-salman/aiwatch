#!/usr/bin/env node
/*
 * Generate RSS 2.0 and Atom feeds from data/published/alerts.json.
 * The output is copied into the site by Vite (public/feeds) on every build.
 *
 * Run: npm run feeds
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_SITE = "https://bashar-salman.github.io/aiwatch/";
export const DEFAULT_LIMIT = 50;

export function escapeXml(value) {
  return (
    String(value ?? "")
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;")
  );
}

function isoDate(value, fallback) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function rssDate(value, fallback) {
  const date = new Date(value);
  return (Number.isNaN(date.getTime()) ? new Date(fallback) : date).toUTCString();
}

function normalized(items, generatedAt, limit) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item && item.title)
    .map((item) => ({
      id: item.id || item.url || item.title,
      title: item.title,
      url: item.url || DEFAULT_SITE,
      summary: item.summary || item.title,
      publishedAt: isoDate(item.publishedAt, generatedAt),
      tags: Array.isArray(item.tags) ? item.tags : [],
    }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit);
}

export function buildFeeds(items, options = {}) {
  const siteUrl = options.siteUrl ?? DEFAULT_SITE;
  const base = siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`;
  const generatedAt = isoDate(options.generatedAt, new Date().toISOString());
  const limit = options.limit ?? DEFAULT_LIMIT;
  const entries = normalized(items, generatedAt, limit);

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AIWatch alerts</title>
    <link>${escapeXml(base)}</link>
    <description>New AI models, releases, stories and security advisories tracked by AIWatch.</description>
    <language>en</language>
    <lastBuildDate>${rssDate(generatedAt, generatedAt)}</lastBuildDate>
    <atom:link href="${escapeXml(base)}feeds/alerts.xml" rel="self" type="application/rss+xml"/>
${entries
  .map(
    (entry) => `    <item>
      <title>${escapeXml(entry.title)}</title>
      <link>${escapeXml(entry.url)}</link>
      <guid isPermaLink="false">${escapeXml(entry.id)}</guid>
      <pubDate>${rssDate(entry.publishedAt, generatedAt)}</pubDate>
      <description>${escapeXml(entry.summary)}</description>
${entry.tags.map((tag) => `      <category>${escapeXml(tag)}</category>`).join("\n")}
    </item>`,
  )
  .join("\n")}
  </channel>
</rss>
`;

  const atom = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>AIWatch alerts</title>
  <subtitle>New AI models, releases, stories and security advisories tracked by AIWatch.</subtitle>
  <id>${escapeXml(base)}</id>
  <link href="${escapeXml(base)}"/>
  <link href="${escapeXml(base)}feeds/atom.xml" rel="self"/>
  <updated>${generatedAt}</updated>
  <author><name>Bashar Salman</name></author>
${entries
  .map(
    (entry) => `  <entry>
    <title>${escapeXml(entry.title)}</title>
    <id>urn:aiwatch:${escapeXml(entry.id)}</id>
    <link href="${escapeXml(entry.url)}"/>
    <updated>${entry.publishedAt}</updated>
    <summary>${escapeXml(entry.summary)}</summary>
${entry.tags.map((tag) => `    <category term="${escapeXml(tag)}"/>`).join("\n")}
  </entry>`,
  )
  .join("\n")}
</feed>
`;

  return { rss, atom, count: entries.length };
}

export async function writeFeeds(options = {}) {
  const root = options.root ?? process.cwd();
  const outDir = path.join(root, "public", "feeds");
  let alerts = null;
  try {
    alerts = JSON.parse(
      await readFile(path.join(root, "data", "published", "alerts.json"), "utf8"),
    );
  } catch {
    /* An empty feed is still valid when the snapshot is missing. */
  }
  const feeds = buildFeeds(alerts?.items ?? [], {
    siteUrl: options.siteUrl,
    generatedAt: options.generatedAt ?? alerts?.generatedAt,
    limit: options.limit,
  });
  await mkdir(outDir, { recursive: true });
  const rssPath = path.join(outDir, "alerts.xml");
  const atomPath = path.join(outDir, "atom.xml");
  await Promise.all([
    writeFile(rssPath, feeds.rss, "utf8"),
    writeFile(atomPath, feeds.atom, "utf8"),
  ]);
  return { rssPath, atomPath, count: feeds.count };
}

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  const { rssPath, atomPath, count } = await writeFeeds();
  console.log(`✓ ${path.relative(process.cwd(), rssPath)} (${count} items)`);
  console.log(`✓ ${path.relative(process.cwd(), atomPath)} (${count} items)`);
}
