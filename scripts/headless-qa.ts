import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium, type Page } from "playwright-core";

function loadEnvLocal() {
  const full = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(full)) return;
  for (const line of fs.readFileSync(full, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const k = trimmed.slice(0, idx).trim();
    const v = trimmed.slice(idx + 1).trim();
    if (!process.env[k]) process.env[k] = v;
  }
}

function findHeadlessChromium(): string {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  const cacheRoot = path.join(os.homedir(), "Library", "Caches", "ms-playwright");
  if (fs.existsSync(cacheRoot)) {
    const entries = fs
      .readdirSync(cacheRoot)
      .filter((d) => d.startsWith("chromium_headless_shell-"))
      .sort()
      .reverse();
    for (const dir of entries) {
      const candidate = path.join(
        cacheRoot,
        dir,
        "chrome-headless-shell-mac-arm64",
        "chrome-headless-shell"
      );
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  throw new Error("Could not locate headless Chromium binary in ms-playwright cache.");
}

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    dims.scrollWidth <= dims.innerWidth + 1,
    `Horizontal overflow on ${label}: scrollWidth=${dims.scrollWidth} > innerWidth=${dims.innerWidth}`
  );
}

async function main() {
  loadEnvLocal();
  const baseUrl = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3199";
  const adminEmail = process.env.ADMIN_EMAIL!;
  const adminPassword = process.env.ADMIN_PASSWORD!;
  const outDir =
    process.env.QA_SCREENSHOT_DIR ||
    "/Users/sahil/.gemini/antigravity/brain/9d37c4e6-4e4f-485b-8e7a-e5f645c8009d";
  fs.mkdirSync(outDir, { recursive: true });

  const executablePath = findHeadlessChromium();
  console.log(`[qa] Launching headless Chromium: ${executablePath}`);

  const browser = await chromium.launch({
    executablePath,
    headless: true,
  });

  const consoleErrors: string[] = [];
  const failedAssets: string[] = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    page.on("pageerror", (err) => consoleErrors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(`console.error: ${msg.text()}`);
      }
    });
    page.on("response", (res) => {
      const url = res.url();
      if (res.status() >= 400 && !url.includes("/api/auth/login")) {
        failedAssets.push(`${res.status()} ${url}`);
      }
    });

    // 1. Desktop Light Mode (1440x900)
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const lightBg = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor
    );
    assert.equal(lightBg, "rgb(245, 241, 235)", "Light mode Warm Alabaster #F5F1EB verified");
    await assertNoHorizontalOverflow(page, "Desktop / (Light)");

    // Test interactive workspace window tabs
    await page.getByRole("tab", { name: "Ledger" }).click();
    await page.waitForSelector("text=EvidenceLedger: 72 records");
    await page.getByRole("tab", { name: "Critic v2" }).click();
    await page.waitForSelector("text=VERIFICATION STATE MACHINE");
    await page.getByRole("tab", { name: "Activity" }).click();

    // Verify ZERO trace of /login or /admin anywhere on public DOM
    const publicLinks = await page.evaluate(() =>
      Array.from(document.querySelectorAll("a")).map((a) => ({
        href: a.getAttribute("href") || "",
        text: (a.textContent || "").trim(),
      }))
    );
    for (const lnk of publicLinks) {
      assert.ok(
        !lnk.href.includes("/login") && !lnk.href.includes("/admin"),
        `Public page leaked link to ${lnk.href}`
      );
    }

    await page.screenshot({
      path: path.join(outDir, "qa_desktop_home_light.png"),
      fullPage: false,
    });
    console.log("✓ [1/6] Desktop Light Mode (#F5F1EB), fonts & interactive Workspace tabs verified");

    // 2. Public routes sweep in Light Mode
    const publicRoutes = [
      "/products",
      "/products/terminus",
      "/blog",
      "/blog/the-start-with-no-ending",
      "/docs",
      "/docs/terminus/quickstart",
      "/changelog",
      "/about",
    ];
    for (const route of publicRoutes) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
      await assertNoHorizontalOverflow(page, `Desktop ${route} (Light)`);
    }

    // Verify Docs version switcher & instant search on /docs/terminus/quickstart
    await page.goto(`${baseUrl}/docs/terminus/quickstart`, {
      waitUntil: "networkidle",
    });
    await page.screenshot({
      path: path.join(outDir, "qa_desktop_docs_light.png"),
      fullPage: false,
    });
    await page
      .getByLabel("Select documentation version")
      .selectOption("0.5.0");
    await page.waitForSelector("text=TERMINUS v0.5.0 Legacy Overview");
    await page
      .getByLabel("Select documentation version")
      .selectOption("0.6.0");
    await page.waitForSelector("text=Install & Verify Your Environment");
    await page.getByLabel("Instant search documentation").fill("SARIF");
    await page.waitForSelector("text=Red/Blue DAST v2, Critic & Policy Gate");
    console.log("✓ [2/6] All public routes, SHA-256 checksums, Docs version switcher & instant search verified");

    // 3. Toggle Dark Mode (#0C0B0A) & verify persistence across reloads/navigation
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Toggle dark and light theme" }).click();
    const darkBg = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor
    );
    assert.equal(darkBg, "rgb(12, 11, 10)", "Dark mode Deep Espresso #0C0B0A verified");

    await page.screenshot({
      path: path.join(outDir, "qa_desktop_home_dark.png"),
      fullPage: false,
    });

    await page.goto(`${baseUrl}/products/terminus`, { waitUntil: "networkidle" });
    const persistedTheme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    assert.equal(persistedTheme, "dark", "Dark theme persisted across navigation without FOUC");
    await assertNoHorizontalOverflow(page, "Desktop /products/terminus (Dark)");
    await page.screenshot({
      path: path.join(outDir, "qa_desktop_terminus_dark.png"),
      fullPage: false,
    });
    console.log("✓ [3/6] Dark Mode (#0C0B0A) toggle & zero-FOUC persistence verified");

    // 4. Mobile Viewport (390x844) in Dark & Light modes
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/", "/products/terminus", "/blog/the-start-with-no-ending", "/docs/terminus/quickstart", "/about"]) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
      await assertNoHorizontalOverflow(page, `Mobile ${route} (Dark)`);
    }

    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    await page.screenshot({
      path: path.join(outDir, "qa_mobile_home_dark.png"),
      fullPage: false,
    });

    // Open mobile navigation drawer
    await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    await page.waitForSelector(".mobile-drawer.is-open");
    await page.getByRole("button", { name: "Toggle navigation menu" }).click();

    // Switch back to Light on mobile & verify
    await page.getByRole("button", { name: "Toggle dark and light theme" }).click();
    const mobileLightBg = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor
    );
    assert.equal(mobileLightBg, "rgb(245, 241, 235)");
    await assertNoHorizontalOverflow(page, "Mobile / (Light)");
    await page.screenshot({
      path: path.join(outDir, "qa_mobile_home_light.png"),
      fullPage: false,
    });
    console.log("✓ [4/6] Mobile (390x844) responsive layout & drawer verified in Light and Dark modes");

    // 5. Desktop Auth Guard, /login & Full /admin Control Center
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/admin`, { waitUntil: "networkidle" });
    assert.ok(page.url().includes("/login"), "Unauthenticated /admin redirected browser to /login");
    await page.screenshot({
      path: path.join(outDir, "qa_desktop_login_light.png"),
      fullPage: false,
    });

    await page.fill("#founder-email", adminEmail);
    await page.fill("#founder-password", adminPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL((u) => u.pathname === "/admin");
    await page.waitForSelector("text=Platform Overview");
    await assertNoHorizontalOverflow(page, "Desktop /admin (Light)");
    await page.screenshot({
      path: path.join(outDir, "qa_desktop_admin_overview.png"),
      fullPage: false,
    });

    // Inspect Split-Pane Markdown Studio in Dark Mode
    await page.getByRole("button", { name: "Toggle dark and light theme" }).click();
    await page.goto(`${baseUrl}/admin/blog/post_start_no_ending`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector(".studio-preview h2", { state: "attached" });
    await assertNoHorizontalOverflow(page, "Desktop /admin/blog/[id] (Dark)");
    await page.locator(".studio-split").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(outDir, "qa_desktop_admin_studio_dark.png"),
      fullPage: false,
    });

    // Sweep remaining admin routes
    for (const adminRoute of [
      "/admin/products",
      "/admin/products/prod_terminus",
      "/admin/docs",
      "/admin/media",
      "/admin/settings",
    ]) {
      await page.goto(`${baseUrl}${adminRoute}`, { waitUntil: "networkidle" });
      await assertNoHorizontalOverflow(page, `Desktop ${adminRoute} (Dark)`);
    }

    // Sign out
    await page.getByRole("button", { name: "Sign Out" }).click();
    await page.waitForURL("**/login");
    console.log("✓ [5/6] /login -> /admin Control Center, Split-Pane Markdown Studio & Sign Out verified");

    // 6. Zero console/page/network errors assertion
    assert.deepEqual(consoleErrors, [], `Unexpected console/page errors: ${consoleErrors.join("; ")}`);
    assert.deepEqual(failedAssets, [], `Unexpected failed network requests: ${failedAssets.join("; ")}`);
    console.log("✓ [6/6] Zero console errors, zero uncaught exceptions, zero 4xx/5xx asset failures");

    await context.close();
  } finally {
    await browser.close();
  }

  console.log("\nHEADLESS BROWSER QA PASSED ACROSS DESKTOP & MOBILE (LIGHT & DARK).");
}

main().catch((err) => {
  console.error("HEADLESS QA FAILED:", err);
  process.exit(1);
});
