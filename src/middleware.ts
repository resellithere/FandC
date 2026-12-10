import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "fandc_session";

function buildCspHeader(): string {
  const isDev = process.env.NODE_ENV !== "production";
  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";
  const connectSrc = isDev
    ? "connect-src 'self' ws: wss: http: https:"
    : "connect-src 'self'";

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    connectSrc,
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ");
}

function applySecurityHeaders(
  res: NextResponse,
  options?: { noIndex?: boolean }
): NextResponse {
  res.headers.set("Content-Security-Policy", buildCspHeader());
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  if (options?.noIndex) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.headers.set("Cache-Control", "private, no-store, max-age=0");
  }
  return res;
}

function resolveRequestOrigin(req: NextRequest): string {
  const host =
    req.headers.get("host") ||
    req.headers.get("x-forwarded-host") ||
    req.nextUrl.host;
  const proto =
    req.headers.get("x-forwarded-proto") ||
    req.nextUrl.protocol.replace(":", "") ||
    "http";
  return `${proto}://${host}`;
}

async function verifyCookieSignatureEdge(
  signedValue: string | undefined
): Promise<boolean> {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.trim().length < 32 || !signedValue) {
    return false;
  }

  const dotIdx = signedValue.indexOf(".");
  if (dotIdx === -1) return false;
  const rawToken = signedValue.slice(0, dotIdx);
  const sigHex = signedValue.slice(dotIdx + 1);

  if (!/^[a-f0-9]{64}$/.test(rawToken) || !/^[a-f0-9]{64}$/i.test(sigHex)) {
    return false;
  }

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret.trim()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const macBuf = await crypto.subtle.sign("HMAC", key, enc.encode(rawToken));
  const macBytes = new Uint8Array(macBuf);
  let macHex = "";
  for (let i = 0; i < macBytes.length; i++) {
    macHex += (macBytes[i] ?? 0).toString(16).padStart(2, "0");
  }

  if (macHex.length !== sigHex.length) return false;
  const lowerSig = sigHex.toLowerCase();
  let diff = 0;
  for (let i = 0; i < macHex.length; i++) {
    diff |= macHex.charCodeAt(i) ^ lowerSig.charCodeAt(i);
  }
  return diff === 0;
}

function checkEdgeCsrf(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  const allowedHosts = new Set(
    [req.headers.get("host"), req.headers.get("x-forwarded-host")]
      .filter((v): v is string => Boolean(v))
      .map((v) => v.split(",")[0]?.trim().toLowerCase() || "")
      .filter(Boolean)
  );
  if (allowedHosts.size === 0) return false;

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      return allowedHosts.has(new URL(origin).host.toLowerCase());
    } catch {
      return false;
    }
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return allowedHosts.has(new URL(referer).host.toLowerCase());
    } catch {
      return false;
    }
  }
  return false;
}

export async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // Never allow credentials in query params on /login
  if (pathname === "/login") {
    if (searchParams.has("email") || searchParams.has("password")) {
      const cleanUrl = new URL("/login", resolveRequestOrigin(req));
      return applySecurityHeaders(NextResponse.redirect(cleanUrl, 302), {
        noIndex: true,
      });
    }
    return applySecurityHeaders(NextResponse.next(), { noIndex: true });
  }

  if (pathname.startsWith("/api/auth")) {
    return applySecurityHeaders(NextResponse.next(), { noIndex: true });
  }

  if (pathname.startsWith("/api/admin")) {
    const cookieVal = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const validSig = await verifyCookieSignatureEdge(cookieVal);
    if (!validSig) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
        { noIndex: true }
      );
    }
    if (!checkEdgeCsrf(req)) {
      return applySecurityHeaders(
        NextResponse.json(
          { error: "CSRF origin verification failed" },
          { status: 403 }
        ),
        { noIndex: true }
      );
    }
    return applySecurityHeaders(NextResponse.next(), { noIndex: true });
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const cookieVal = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const validSig = await verifyCookieSignatureEdge(cookieVal);
    if (!validSig) {
      const loginUrl = new URL("/login", resolveRequestOrigin(req));
      loginUrl.searchParams.set("next", pathname);
      return applySecurityHeaders(NextResponse.redirect(loginUrl, 302), {
        noIndex: true,
      });
    }
    return applySecurityHeaders(NextResponse.next(), { noIndex: true });
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|fonts/|brand/).*)",
  ],
};
