import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("AIWatch smoke", () => {
  test("loads the home page", async ({ page }) => {
    await page.goto("/#/");
    await expect(page).toHaveTitle(/AIWatch/i);
    await expect(page.locator("main h1").first()).toBeVisible();
  });

  test("switches between English and Arabic", async ({ page }) => {
    await page.goto("/#/");
    const html = page.locator("html");
    const before = await html.getAttribute("dir");
    await page
      .locator('header button[aria-label="Language"], header button[aria-label="اللغة"]')
      .first()
      .click();
    await expect(html).not.toHaveAttribute("dir", before ?? "ltr");
  });

  test("opens the fit and alerts pages", async ({ page }) => {
    await page.goto("/#/fit");
    await expect(page.locator("main h1").first()).toBeVisible();

    await page.goto("/#/alerts");
    await expect(page.locator("main h1").first()).toBeVisible();
  });

  test("has no critical accessibility violations on the home page", async ({ page }) => {
    await page.goto("/#/");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const critical = results.violations.filter((violation) => violation.impact === "critical");
    expect(critical).toEqual([]);
  });

  test("serves a validated published snapshot", async ({ request }) => {
    const manifest = await (await request.get("/data/manifest.json")).json();
    expect(manifest.schemaVersion).toBe(1);
    expect(manifest.counts.alerts).toBeGreaterThan(0);

    const alerts = await (await request.get("/data/alerts.json")).json();
    expect(alerts.items.length).toBeGreaterThan(0);
    expect(alerts.items[0].provenance.sourceUrl).toMatch(/^https?:\/\//);
    expect(alerts.items[0].provenance.verifiedAt).toBeTruthy();
  });

  test("shows data freshness and filters security alerts", async ({ page }) => {
    await page.goto("/#/sources");
    await expect(page.getByText("Published data", { exact: true })).toBeVisible();
    await expect(page.getByText("Live pipeline", { exact: true })).toBeVisible();

    await page.goto("/#/alerts");
    const security = page.getByRole("button", { name: /Security/ });
    await security.click();
    await expect(security).toHaveAttribute("aria-pressed", "true");
  });
});
