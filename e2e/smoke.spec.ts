import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("AIWatch smoke", () => {
  test("loads the home page", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/AIWatch/i);
    await expect(page.locator("main h1").first()).toBeVisible();
  });

  test("rotates the hardware spotlight from real fit data", async ({ page }) => {
    await page.goto("/");
    const name = page.locator(".hero-card-model .hero-model-link");
    await expect(name).toBeVisible();
    const first = await name.innerText();
    await page.getByRole("button", { name: /next example/i }).click();
    await expect(name).not.toHaveText(first);
    await expect(page.getByRole("link", { name: /open this fit/i })).toHaveAttribute(
      "href",
      /\/fit\?preset=/,
    );
  });

  test("rotates the live update ticker", async ({ page }) => {
    await page.goto("/");
    const ticker = page.locator(".news-ticker");
    await expect(ticker).toBeVisible();
    // Hover first so the timed rotation cannot change the item mid-assertion.
    await ticker.hover();
    const title = ticker.locator(".news-ticker-title");
    const first = await title.getAttribute("href");
    await ticker.getByRole("button", { name: /next update/i }).click();
    await expect(title).not.toHaveAttribute("href", first ?? "");

    await ticker.getByRole("button", { name: /pause ticker/i }).click();
    await expect(ticker.getByRole("button", { name: /resume ticker/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("switches between English and Arabic", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const before = await html.getAttribute("dir");
    await page.locator("header .lang-btn").first().click();
    await expect(html).not.toHaveAttribute("dir", before ?? "ltr");
  });

  test("navigates from the sidebar and shows the founder credit", async ({ page }) => {
    await page.goto("/");
    const sidebar = page.locator(".side-nav");
    await expect(sidebar).toBeVisible();
    await expect(sidebar.getByRole("link", { name: /Bashar Salman/ })).toBeVisible();
    await sidebar.getByRole("link", { name: "Agents" }).click();
    await expect(page.locator("main h1").first()).toContainText(/autonomous/i);
    await expect(sidebar.getByRole("link", { name: "Agents" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("treats the historical snapshot as read on a fresh install", async ({ page }) => {
    await page.goto("/alerts");
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const raw = localStorage.getItem("aiwatch.v1.liveAlerts");
            return raw ? (JSON.parse(raw) as { read: boolean }[]).length : 0;
          }),
        { timeout: 15_000 },
      )
      .toBeGreaterThan(0);
    const unread = await page.evaluate(() => {
      const alerts = JSON.parse(localStorage.getItem("aiwatch.v1.liveAlerts") || "[]");
      return alerts.filter((alert: { read: boolean }) => !alert.read).length;
    });
    // A live sync can legitimately discover a couple of items after the
    // baseline; the point is that history is not dumped in as unread.
    expect(unread).toBeLessThan(10);
    const badge = page.locator(".alert-count");
    if ((await badge.count()) > 0) {
      expect(Number.parseInt(await badge.innerText(), 10)).toBeLessThan(10);
    }
  });

  test("opens real paths and migrates old hash links", async ({ page }) => {
    await page.goto("/agents");
    await expect(page.locator("main h1").first()).toContainText(/autonomous/i);
    expect(new URL(page.url()).pathname).toBe("/agents");

    // Links shared by the hash-routing releases still land on the right page.
    await page.goto("/#/fit?preset=p_rtx3060");
    await expect(page.locator("main h1").first()).toBeVisible();
    const migrated = new URL(page.url());
    expect(migrated.pathname).toBe("/fit");
    expect(migrated.hash).toBe("");
    expect(migrated.search).toBe("?preset=p_rtx3060");
  });

  test("filters the agents directory", async ({ page }) => {
    await page.goto("/agents");
    await expect(page.locator(".directory-card").first()).toBeVisible();
    const before = await page.locator(".directory-card").count();
    await page.getByRole("button", { name: /^Security\b/ }).click();
    const after = await page.locator(".directory-card").count();
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(before);
  });

  test("opens the fit and alerts pages", async ({ page }) => {
    await page.goto("/fit");
    await expect(page.locator("main h1").first()).toBeVisible();

    await page.getByRole("button", { name: /find models for this machine/i }).click();
    await expect(page.getByText("Measured vs modelled accuracy")).toBeVisible();

    await page.goto("/alerts");
    await expect(page.locator("main h1").first()).toBeVisible();
  });

  test("has no serious accessibility violations on any route in EN and AR", async ({ page }) => {
    // Full document loads for 18 routes in two locales plus axe runs exceed the
    // default timeout now that every route is a real URL.
    test.setTimeout(240_000);
    test.slow();
    const routes = [
      "/",
      "/models",
      "/models/local",
      "/models/quantized",
      "/models/cyber",
      "/models/qwen-qwen3-8b",
      "/agents",
      "/tools",
      "/projects",
      "/news",
      "/fit",
      "/hardware",
      "/compare",
      "/watchlist",
      "/sources",
      "/alerts",
      "/about",
      "/settings",
    ];

    for (const locale of ["en", "ar"]) {
      // A hash change does not reload the document, so set the language and
      // reload once before walking the routes.
      await page.goto("/");
      await page.evaluate((lang) => localStorage.setItem("aiwatch.v1.lang", lang), locale);
      await page.reload();
      for (const route of routes) {
        await page.goto(route);
        await expect(page.locator("main h1").first()).toBeVisible();
        if (locale === "ar") {
          await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
        }
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        const blocking = results.violations.filter(
          (violation) => violation.impact === "critical" || violation.impact === "serious",
        );
        expect(blocking, `serious axe violations on ${locale} ${route}`).toEqual([]);
      }
    }
  });

  test("searches models, security tools and pages", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: /Search/ })
      .first()
      .click();
    const input = page.getByPlaceholder("Search models, devices, sources…");
    await input.fill("garak");
    await expect(page.getByText("Security directory", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Garak/ }).first().click();
    await expect(page).toHaveURL(/\/models\/cyber/);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.getByText("Garak", { exact: true }).first()).toBeVisible();
  });

  test("persists a saved model filter across reloads", async ({ page }) => {
    await page.goto("/models");
    await page.getByPlaceholder("Search by name, vendor, family or tag…").fill("qwen");
    await page.getByRole("button", { name: "Save filter" }).click();
    const preset = page.getByRole("button", { name: "qwen", exact: true });
    await expect(preset).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "qwen", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Remove filter qwen" }).click();
    await expect(page.getByRole("button", { name: "qwen", exact: true })).toHaveCount(0);
  });

  test("toggles difference-only comparison", async ({ page }) => {
    await page.goto("/compare?ids=qwen-qwen3-32b,meta-llama-3-3-70b");
    await expect(page.locator("table.compare-table")).toBeVisible();
    const toggle = page.getByRole("button", { name: "Only differences" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  test("serves a validated published snapshot", async ({ request }) => {
    const manifest = await (await request.get("/data/manifest.json")).json();
    expect(manifest.schemaVersion).toBe(1);
    expect(manifest.counts.alerts).toBeGreaterThan(0);

    const alerts = await (await request.get("/data/alerts.json")).json();
    expect(alerts.items.length).toBeGreaterThan(0);
    expect(alerts.items[0].provenance.sourceUrl).toMatch(/^https?:\/\//);
    expect(alerts.items[0].provenance.verifiedAt).toBeTruthy();

    const calibration = await (await request.get("/data/calibration.json")).json();
    expect(calibration.summary.samples).toBeGreaterThan(0);
    expect(
      calibration.runtimes.every((runtime: { factor: number }) => runtime.factor <= 1.25),
    ).toBe(true);
  });

  test("checks for updates in settings", async ({ page }) => {
    const probed: string[] = [];
    await page.route("**/version.json*", (route) => {
      probed.push(new URL(route.request().url()).pathname);
      return route.fulfill({ json: { version: "9.9.9" } });
    });
    await page.goto("/settings");
    await expect(page.locator("main h1").first()).toBeVisible();
    await page.getByRole("button", { name: "Check for updates" }).click();
    await expect(page.getByText("Version 9.9.9 is available.")).toBeVisible();
    expect(probed[0]).toBe("/aiwatch/version.json");
    // The dev server runs on 127.0.0.1, which is treated like a packaged build.
    await expect(page.getByRole("link", { name: "Download installer" })).toHaveAttribute(
      "href",
      /releases\/download\/v9\.9\.9\//,
    );

    await page.unroute("**/version.json*");
    await page.route("**/version.json*", (route) => route.fulfill({ json: { version: "0.0.1" } }));
    await page.getByRole("button", { name: "Check for updates" }).click();
    await expect(page.getByText(/latest version/)).toBeVisible();
  });

  test("opens the command palette with keyboard navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header .search-trigger")).toBeVisible();
    await page.keyboard.press("Control+k");
    const panel = page.locator(".search-panel");
    await expect(panel).toBeVisible();
    const input = panel.locator("input");
    await expect(input).toBeFocused();
    const active = panel.locator(".search-item.active");
    await expect(active).toContainText("Toggle light / dark theme");
    await page.keyboard.press("ArrowDown");
    await expect(active).toContainText("Switch language");
    await page.keyboard.press("ArrowUp");
    await expect(active).toContainText("Toggle light / dark theme");

    await input.fill("Settings");
    await expect(active).toContainText("Settings");
    await page.keyboard.press("Enter");
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(/\/settings$/);

    await page.keyboard.press("Control+k");
    await expect(input).toBeFocused();
    await input.fill("Ollama");
    await expect(panel.locator(".search-item", { hasText: "Ollama" }).first()).toBeVisible();
    await expect(panel.locator(".search-group-title", { hasText: "Tools" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });

  test("shares filter state through the URL", async ({ page }) => {
    await page.goto("/agents?cat=security");
    await expect(page.locator(".directory-card").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /^Security\b/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator(".copy-link-btn")).toBeVisible();
    const filtered = await page.locator(".directory-card").count();
    await page.goto("/agents");
    await expect(page.locator(".directory-card").first()).toBeVisible();
    const all = await page.locator(".directory-card").count();
    expect(filtered).toBeGreaterThan(0);
    expect(filtered).toBeLessThan(all);

    await page.goto("/agents?q=zzzzzz");
    await expect(page.locator(".empty-state")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.locator(".directory-card").first()).toBeVisible();
    expect(new URL(page.url()).search).toBe("");
  });

  test("collects models in the comparison tray and shows breadcrumbs", async ({ page }) => {
    await page.goto("/models/qwen-qwen3-8b");
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs).toBeVisible();
    await expect(crumbs.getByRole("link", { name: "Models" })).toBeVisible();
    await page.getByRole("button", { name: "Add to compare" }).click();
    const tray = page.locator(".compare-tray");
    await expect(tray).toBeVisible();
    await expect(tray).toContainText("1 selected for comparison");
    await tray.getByRole("button", { name: "Compare" }).click();
    await expect(page).toHaveURL(/\/compare\?ids=qwen-qwen3-8b$/);
    await expect(tray).toBeHidden();
  });

  test("shows the keyboard shortcuts dialog and toggles the theme", async ({ page }) => {
    await page.goto("/");
    const theme = page.locator("html");
    const before = await theme.getAttribute("data-theme");
    await page.keyboard.down("Shift");
    await page.keyboard.press("Slash");
    await page.keyboard.up("Shift");
    const dialog = page.locator(".shortcuts-panel");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Keyboard shortcuts");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.keyboard.press("t");
    await expect(theme).not.toHaveAttribute("data-theme", before ?? "dark");
  });

  test("paginates alerts", async ({ page }) => {
    await page.goto("/alerts");
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.locator(".alert-card").first()).toBeVisible();
    const first = await page.locator(".alert-card").first().innerText();
    await expect(page.locator(".pagination-range")).toContainText("1–20");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.locator(".pagination-range")).toContainText("21–");
    await expect(page.locator(".alert-card").first()).not.toHaveText(first);
    await expect(page.locator(".page-btn.active")).toHaveText("2");
  });

  test("shows data freshness and filters security alerts", async ({ page }) => {
    await page.goto("/sources");
    await expect(page.getByText("Published data", { exact: true })).toBeVisible();
    await expect(page.getByText("Live pipeline", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "How much of the fit is measured" }),
    ).toBeVisible();
    await expect(page.getByText("Needs a measurement (highest impact first)")).toBeVisible();

    await page.goto("/alerts");
    const security = page.getByRole("button", { name: /Security/ });
    await security.click();
    await expect(security).toHaveAttribute("aria-pressed", "true");
  });

  test("builds a measurement report locally and sends nothing", async ({ page }) => {
    await page.goto("/sources");
    const sent: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/issues/new")) sent.push(request.url());
    });

    await page
      .getByRole("button", { name: /add a measurement/i })
      .first()
      .click();
    await page.locator(".submission-panel input[type=number]").first().fill("99.5");
    await page.getByRole("button", { name: /generate report/i }).click();

    const link = page.getByRole("link", { name: /open github issue/i });
    await expect(link).toHaveAttribute(
      "href",
      /^https:\/\/github\.com\/bashar-salman\/aiwatch\/issues\/new\?labels=measurement/,
    );
    await expect(page.locator(".submission-result textarea")).toContainText('"tokensPerSec": 99.5');
    expect(sent).toEqual([]);
  });

  test("keeps the shell and snapshot usable with no network", async ({ page, context }) => {
    await page.goto("/");
    await expect(page.locator("main h1").first()).toBeVisible();

    const controlled = () =>
      page.evaluate(() => Boolean(navigator.serviceWorker?.controller)).catch(() => false);
    if (!(await controlled())) {
      await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, {
        timeout: 20_000,
      });
    }
    // A reload with the worker in control populates the runtime cache for the
    // module graph the dev server serves.
    await page.reload();
    await expect(page.locator(".conn-status:visible").first()).toHaveText(/healthy|synced/i);

    await context.setOffline(true);
    try {
      await page.reload();
      await expect(page.locator("main h1").first()).toBeVisible();
      await expect(page.locator(".conn-status:visible").first()).toHaveText(/Offline|دون اتصال/);
    } finally {
      await context.setOffline(false);
    }
  });
});
