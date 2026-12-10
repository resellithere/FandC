import { NextResponse } from "next/server";
import {
  extractClientIp,
  parseCookieHeader,
  revokeSessionByCookie,
  SESSION_COOKIE_NAME,
  verifyCsrfOrigin,
} from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function POST(req: Request) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "CSRF origin verification failed" },
      { status: 403 }
    );
  }

  const ipAddress = extractClientIp(req.headers);
  const signed = parseCookieHeader(
    req.headers.get("cookie"),
    SESSION_COOKIE_NAME
  );
  const userId = revokeSessionByCookie(signed);

  logAuditEvent({
    actorId: userId,
    action: "LOGOUT",
    targetType: "session",
    targetId: userId ?? "anonymous",
    ipAddress,
  });

  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    new URL(req.url).protocol === "https:";

  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 0,
  });
  return res;
}
