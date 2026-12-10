import { NextResponse } from "next/server";
import {
  authenticateFounderCredentials,
  createAdminSession,
  extractClientIp,
  isLoginRateLimited,
  recordLoginAttempt,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { loginSchema } from "@/lib/validators";

function resolveBaseOrigin(req: Request): string {
  const host =
    req.headers.get("host") ||
    req.headers.get("x-forwarded-host") ||
    new URL(req.url).host;
  const proto =
    req.headers.get("x-forwarded-proto") ||
    new URL(req.url).protocol.replace(":", "") ||
    "http";
  return `${proto}://${host}`;
}

function sanitizeNextPath(raw: unknown): string {
  if (
    typeof raw === "string" &&
    raw.startsWith("/admin") &&
    !raw.startsWith("//")
  ) {
    return raw;
  }
  return "/admin";
}

export async function POST(req: Request) {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  const isFormSubmission =
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data");
  const baseOrigin = resolveBaseOrigin(req);

  if (!verifyCsrfOrigin(req)) {
    if (isFormSubmission) {
      return NextResponse.redirect(
        new URL("/login?error=csrf", baseOrigin),
        303
      );
    }
    return NextResponse.json(
      { error: "CSRF origin verification failed" },
      { status: 403 }
    );
  }

  const ipAddress = extractClientIp(req.headers);

  let rawPayload: { email?: unknown; password?: unknown; next?: unknown } = {};
  if (isFormSubmission) {
    try {
      const fd = await req.formData();
      rawPayload = {
        email: fd.get("email"),
        password: fd.get("password"),
        next: fd.get("next"),
      };
    } catch {
      return NextResponse.redirect(
        new URL("/login?error=invalid", baseOrigin),
        303
      );
    }
  } else {
    try {
      rawPayload = (await req.json()) as typeof rawPayload;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 }
      );
    }
  }

  const safeNext = sanitizeNextPath(rawPayload.next);

  const parsed = loginSchema.safeParse(rawPayload);
  if (!parsed.success) {
    if (isFormSubmission) {
      const errUrl = new URL("/login", baseOrigin);
      errUrl.searchParams.set("error", "invalid");
      if (safeNext !== "/admin") errUrl.searchParams.set("next", safeNext);
      return NextResponse.redirect(errUrl, 303);
    }
    return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
  }

  const { email, password } = parsed.data;

  if (isLoginRateLimited(ipAddress, email)) {
    logAuditEvent({
      actorId: null,
      action: "LOGIN_RATE_LIMITED",
      targetType: "auth",
      targetId: email.toLowerCase(),
      ipAddress,
      metadata: { reason: "5 failed attempts within 15m window" },
    });
    if (isFormSubmission) {
      return NextResponse.redirect(
        new URL("/login?error=ratelimit", baseOrigin),
        303
      );
    }
    return NextResponse.json(
      {
        error:
          "Too many failed sign-in attempts. Please wait 15 minutes before trying again.",
      },
      { status: 429 }
    );
  }

  let user: ReturnType<typeof authenticateFounderCredentials>;
  try {
    user = authenticateFounderCredentials(email, password);
  } catch {
    if (isFormSubmission) {
      return NextResponse.redirect(
        new URL("/login?error=config", baseOrigin),
        303
      );
    }
    return NextResponse.json(
      { error: "Authentication subsystem misconfigured" },
      { status: 500 }
    );
  }

  if (!user) {
    recordLoginAttempt(ipAddress, email, false);
    logAuditEvent({
      actorId: null,
      action: "LOGIN_FAIL",
      targetType: "auth",
      targetId: email.toLowerCase(),
      ipAddress,
    });
    if (isFormSubmission) {
      const errUrl = new URL("/login", baseOrigin);
      errUrl.searchParams.set("error", "invalid");
      if (safeNext !== "/admin") errUrl.searchParams.set("next", safeNext);
      return NextResponse.redirect(errUrl, 303);
    }
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  recordLoginAttempt(ipAddress, email, true);
  const session = createAdminSession({
    userId: user.id,
    ipAddress,
    userAgent: req.headers.get("user-agent") || "unknown",
  });

  logAuditEvent({
    actorId: user.id,
    action: "LOGIN_OK",
    targetType: "session",
    targetId: session.sessionId,
    ipAddress,
    metadata: { email: user.email },
  });

  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    new URL(req.url).protocol === "https:";

  const res = isFormSubmission
    ? NextResponse.redirect(new URL(safeNext, baseOrigin), 303)
    : NextResponse.json({
        ok: true,
        redirectTo: safeNext,
        user: { name: user.name, email: user.email, role: user.role },
      });

  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: session.signedCookieValue,
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });

  return res;
}
