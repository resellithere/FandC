import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { auditLogs, loginAttempts, productReleases, sessions } from "../src/db/schema";
import { sha256Hex } from "../src/lib/crypto";
import { renderSanitizedMarkdown } from "../src/lib/markdown";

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

async function main() {
  loadEnvLocal();
  const baseUrl = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3199";
  const adminEmail = process.env.ADMIN_EMAIL!;
  const adminPassword = process.env.ADMIN_PASSWORD!;
  assert.ok(adminEmail && adminPassword, "Missing ADMIN_EMAIL or ADMIN_PASSWORD");

  console.log(`[verify] Testing live platform at ${baseUrl}`);

  // 1. Direct Markdown XSS Sanitizer Unit Assertions
  const maliciousMd = `# Security Test

<script>window.__pwned = 1;</script>

Inline <img src="x" onerror="alert(1)" /> and <iframe src="https://evil.example"></iframe> test.

[Click Me](javascript:alert(document.cookie))

Normal **bold** text and \`code\`.`;

  const sanitizedHtml = await renderSanitizedMarkdown(maliciousMd);
  assert.ok(!sanitizedHtml.includes("<script"), "Script tag must be stripped");
  assert.ok(!sanitizedHtml.includes("onerror"), "onerror handler must be stripped");
  assert.ok(!sanitizedHtml.includes("<iframe"), "iframe must be stripped");
  assert.ok(!sanitizedHtml.includes("javascript:"), "javascript: URI must be stripped");
  assert.ok(sanitizedHtml.includes("<strong>bold</strong>"), "Safe GFM formatting preserved");
  console.log("✓ [1/8] Markdown XSS sanitization verified (script/onerror/iframe/javascript: stripped)");

  // 2. Security Headers, Query-Param Stripping & Unauthenticated /admin Redirect
  const homeHtml = await (await fetch(`${baseUrl}/`)).text();
  assert.ok(!homeHtml.includes('href="/login"'), "Public homepage must have zero /login links");
  assert.ok(!homeHtml.includes('href="/admin"'), "Public homepage must have zero /admin links");
  assert.ok(!homeHtml.includes("Founder Sign-In"), "Public homepage must not mention Founder Sign-In");

  const leakedQueryRes = await fetch(
    `${baseUrl}/login?email=test%40example.com&password=secret`,
    { redirect: "manual" }
  );
  assert.equal(leakedQueryRes.status, 302, "Query credentials on /login must redirect immediately");
  assert.equal(
    new URL(leakedQueryRes.headers.get("location")!, baseUrl).search,
    "",
    "Redirected /login URL must strip query credentials"
  );

  // Native HTML form POST fallback test (works even before JS hydration)
  const formPostRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Origin: baseUrl,
    },
    body: new URLSearchParams({
      email: adminEmail,
      password: adminPassword,
      next: "/admin",
    }).toString(),
  });
  assert.equal(formPostRes.status, 303, "Form POST login must 303-redirect to /admin");
  assert.equal(
    new URL(formPostRes.headers.get("location")!, baseUrl).pathname,
    "/admin"
  );
  assert.ok(
    (formPostRes.headers.get("set-cookie") || "").includes("fandc_session="),
    "Form POST login must mint session cookie"
  );

  const adminPageRes = await fetch(`${baseUrl}/admin`, { redirect: "manual" });
  assert.equal(adminPageRes.status, 302, "Unauthenticated /admin must redirect (302)");
  assert.ok(
    adminPageRes.headers.get("location")?.includes("/login"),
    "Unauthenticated /admin must redirect to /login"
  );
  assert.equal(adminPageRes.headers.get("x-content-type-options"), "nosniff");
  assert.equal(adminPageRes.headers.get("x-frame-options"), "DENY");
  assert.ok(
    adminPageRes.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"),
    "CSP header must be present"
  );
  console.log("✓ [2/8] Unauthenticated /admin -> 302 /login + CSP/nosniff/X-Frame-Options headers verified");

  // 3. Unauthenticated & Forged-Cookie /api/admin/* -> 401 JSON
  const protectedEndpoints: Array<[string, string]> = [
    ["GET", "/api/admin/products"],
    ["POST", "/api/admin/products"],
    ["GET", "/api/admin/posts"],
    ["POST", "/api/admin/posts"],
    ["GET", "/api/admin/docs"],
    ["GET", "/api/admin/media"],
    ["PUT", "/api/admin/settings"],
  ];

  for (const [method, ep] of protectedEndpoints) {
    const res = await fetch(`${baseUrl}${ep}`, {
      method,
      headers: {
        Origin: baseUrl,
        Cookie: "fandc_session=deadbeef.forgedsignature",
      },
    });
    assert.equal(
      res.status,
      401,
      `Expected 401 on unauthenticated ${method} ${ep}, got ${res.status}`
    );
    const json = (await res.json()) as { error?: string };
    assert.equal(json.error, "Unauthorized");
  }
  console.log("✓ [3/8] All /api/admin/* endpoints fail closed with 401 JSON when unauthenticated or forged");

  // 4. Founder Login + Verify SHA-256 Hashed Token in SQLite (raw token never stored)
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: baseUrl,
    },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
  });
  assert.equal(loginRes.status, 200, "Valid founder login must succeed");
  const setCookie = loginRes.headers.get("set-cookie") || "";
  assert.ok(setCookie.includes("HttpOnly"), "Session cookie must be HttpOnly");
  assert.ok(
    setCookie.toLowerCase().includes("samesite=lax"),
    "Session cookie must enforce SameSite=Lax"
  );

  const cookiePair = setCookie.split(";")[0]!;
  const signedVal = decodeURIComponent(cookiePair.split("=")[1]!);
  const rawToken = signedVal.split(".")[0]!;

  const db = getDb();
  const rawMatch = db
    .select()
    .from(sessions)
    .where(eq(sessions.tokenHash, rawToken))
    .get();
  assert.equal(rawMatch, undefined, "Raw session token MUST NEVER be stored in SQLite");

  const hashedMatch = db
    .select()
    .from(sessions)
    .where(eq(sessions.tokenHash, sha256Hex(rawToken)))
    .get();
  assert.ok(hashedMatch, "SHA-256 hashed session token must exist in SQLite");
  console.log("✓ [4/8] Founder login minted HttpOnly SameSite=Lax cookie & SHA-256 hashed SQLite session");

  // 5. CSRF Origin Enforcement on Authenticated Mutation
  const csrfRes = await fetch(`${baseUrl}/api/admin/posts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://evil-attacker.example",
      Cookie: cookiePair,
    },
    body: JSON.stringify({}),
  });
  assert.equal(csrfRes.status, 403, "Cross-origin admin POST must be blocked with 403");
  console.log("✓ [5/8] CSRF Origin check blocks cross-origin mutations with 403");

  // 6. Admin CRUD Live Update + Stored XSS Sanitization on Public Route
  const testSlug = `qa-live-verification-${Date.now()}`;
  const createRes = await fetch(`${baseUrl}/api/admin/posts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: baseUrl,
      Cookie: cookiePair,
    },
    body: JSON.stringify({
      slug: testSlug,
      title: "Live CMS Verification Note",
      excerpt: "Automated end-to-end verification of live SQLite updates and XSS sanitization.",
      contentMarkdown:
        "## Verified Section\n\nSafe body paragraph.\n\n<script>alert('stored-xss')</script>\n[bad](javascript:alert(1))",
      category: "security",
      tags: ["qa", "security"],
      status: "published",
      pinned: false,
    }),
  });
  assert.equal(createRes.status, 200, "Admin post creation must succeed");
  const createdData = (await createRes.json()) as { ok: boolean; id: string };
  assert.ok(createdData.id, "Created post ID returned");

  const publicBlogRes = await fetch(`${baseUrl}/blog/${testSlug}`);
  assert.equal(publicBlogRes.status, 200, "Newly published post must be live immediately on /blog/[slug]");
  const publicHtml = await publicBlogRes.text();
  assert.ok(publicHtml.includes("Live CMS Verification Note"), "Headline rendered live");
  assert.ok(publicHtml.includes("Safe body paragraph."), "Markdown body rendered live");
  assert.ok(!publicHtml.includes("<script>alert('stored-xss')</script>"), "Stored XSS script stripped on public page");
  assert.ok(!publicHtml.includes("javascript:alert(1)"), "javascript: link stripped on public page");

  const delRes = await fetch(`${baseUrl}/api/admin/posts/${createdData.id}`, {
    method: "DELETE",
    headers: {
      Origin: baseUrl,
      Cookie: cookiePair,
    },
  });
  assert.equal(delRes.status, 200, "Admin post deletion must succeed");

  const afterDelRes = await fetch(`${baseUrl}/blog/${testSlug}`);
  assert.equal(afterDelRes.status, 404, "Deleted post must immediately return 404 on public site");
  console.log("✓ [6/8] Admin CRUD reflects immediately on public pages with zero stored XSS");

  // 7. Verified SHA-256 Binary Download Stream & Counter Increment
  const beforeRel = db
    .select()
    .from(productReleases)
    .where(eq(productReleases.id, "rel_terminus_060_vsix"))
    .get()!;
  const dlRes = await fetch(`${baseUrl}/api/downloads/rel_terminus_060_vsix`);
  assert.equal(dlRes.status, 200, "VSIX download endpoint must return 200");
  assert.equal(
    dlRes.headers.get("x-checksum-sha256"),
    beforeRel.sha256,
    "X-Checksum-Sha256 header must match recorded SHA-256"
  );
  const dlBuf = Buffer.from(await dlRes.arrayBuffer());
  assert.equal(sha256Hex(dlBuf), beforeRel.sha256, "Downloaded bytes match SHA-256");

  const afterRel = db
    .select()
    .from(productReleases)
    .where(eq(productReleases.id, "rel_terminus_060_vsix"))
    .get()!;
  assert.equal(
    afterRel.downloadCount,
    beforeRel.downloadCount + 1,
    "Download counter incremented in SQLite"
  );
  console.log("✓ [7/8] Binary download verified against SHA-256 & counter incremented");

  // 8. Brute-Force Rate Limiting (5 failures / 15m -> 429)
  const testIp = "203.0.113.177";
  const probeEmail = "ratelimit-probe@fandc.dev";
  db.delete(loginAttempts).where(eq(loginAttempts.ipAddress, testIp)).run();

  for (let i = 1; i <= 5; i++) {
    const failRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: baseUrl,
        "X-Forwarded-For": testIp,
      },
      body: JSON.stringify({ email: probeEmail, password: "wrong-password-123" }),
    });
    assert.equal(failRes.status, 401, `Attempt ${i} should return 401`);
  }

  const lockedRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: baseUrl,
      "X-Forwarded-For": testIp,
    },
    body: JSON.stringify({ email: probeEmail, password: "wrong-password-123" }),
  });
  assert.equal(lockedRes.status, 429, "6th failed login within 15m must be locked out with 429");

  // Clean up synthetic rate-limit probe attempts & logout test session
  db.delete(loginAttempts).where(eq(loginAttempts.ipAddress, testIp)).run();
  await fetch(`${baseUrl}/api/auth/logout`, {
    method: "POST",
    headers: { Origin: baseUrl, Cookie: cookiePair },
  });

  const auditCount = db.select().from(auditLogs).all().length;
  assert.ok(auditCount >= 6, "Append-only audit_logs recorded auth & CMS mutations");
  console.log(`✓ [8/8] Brute-force rate limiter (429) & append-only audit_logs (${auditCount} entries) verified`);
  console.log("\nALL SECURITY, AUTH, XSS, SHA-256 & LIVE CMS CHECKS PASSED.");
}

main().catch((err) => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});
