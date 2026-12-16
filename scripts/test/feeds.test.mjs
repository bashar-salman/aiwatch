import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFeeds, escapeXml } from "../feeds.mjs";

const NOW = "2026-12-09T12:00:00.000Z";

const items = [
  {
    id: "security:a&b",
    kind: "security",
    title: "CVE <critical> & patch",
    url: "https://example.test/a?x=1&y=2",
    summary: 'Fix <script> "now"',
    publishedAt: "2026-12-09T10:00:00.000Z",
    tags: ["security", "cve"],
  },
  {
    id: "release:old",
    kind: "release",
    title: "Older release",
    url: "https://example.test/old",
    summary: "Older",
    publishedAt: "2026-12-08T10:00:00.000Z",
    tags: ["release"],
  },
  { id: "empty", title: "", url: "https://example.test/empty" },
];

test("escapeXml escapes markup and drops control characters", () => {
  assert.equal(
    escapeXml("a & b < c > \"d\" 'e'"),
    "a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;",
  );
  assert.equal(escapeXml("a\u0000b"), "ab");
  assert.equal(escapeXml(null), "");
});

test("buildFeeds sorts newest first, drops empty titles and escapes content", () => {
  const { rss, atom, count } = buildFeeds(items, {
    siteUrl: "https://example.test/aiwatch",
    generatedAt: NOW,
    limit: 10,
  });

  assert.equal(count, 2);
  assert.ok(rss.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(atom.includes('<feed xmlns="http://www.w3.org/2005/Atom">'));
  assert.ok(rss.indexOf("CVE &lt;critical&gt; &amp; patch") < rss.indexOf("Older release"));
  assert.ok(rss.includes("https://example.test/aiwatch/feeds/alerts.xml"));
  assert.ok(atom.includes("https://example.test/aiwatch/feeds/atom.xml"));
  assert.ok(!rss.includes("<script>"));
  assert.ok(rss.includes("&lt;script&gt;"));
  assert.equal((rss.match(/<item>/g) ?? []).length, 2);
  assert.equal((atom.match(/<entry>/g) ?? []).length, 2);
});

test("buildFeeds respects the limit and produces a valid empty feed", () => {
  const limited = buildFeeds(items, { generatedAt: NOW, limit: 1 });
  assert.equal(limited.count, 1);
  assert.equal((limited.rss.match(/<item>/g) ?? []).length, 1);

  const empty = buildFeeds([], { generatedAt: NOW });
  assert.equal(empty.count, 0);
  assert.ok(empty.rss.includes("</channel>"));
  assert.ok(empty.atom.includes("</feed>"));
});
