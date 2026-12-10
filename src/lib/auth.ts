import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq, gt, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { loginAttempts, sessions, users } from "@/db/schema";
import {
  generateOpaqueToken,
  hashPasswordScrypt,
  newId,
  sha256Hex,
  signCookieToken,
  verifyPasswordScrypt,
  verifySignedCookieToken,
} from "./crypto";

export const SESSION_COOKIE_NAME = "fandc_session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_FAILURES = 5;

// Precomputed dummy scrypt hash so unknown-email checks consume identical CPU time
const DUMMY_PASSWORD_HASH = hashPasswordScrypt("fandc-constant-time-dummy-key");

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error(
      "Fail-closed: AUTH_SECRET environment variable must be at least 32 characters."
    );
  }
  return secret.trim();
}

export function extractClientIp(reqHeaders: Headers): string {
  const xff = reqHeaders.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = reqHeaders.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "127.0.0.1";
}

export function verifyCsrfOrigin(req: Request): boolean {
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

export function isLoginRateLimited(ipAddress: string, email: string): boolean {
  const db = getDb();
  const cutoff = Date.now() - RATE_LIMIT_WINDOW_MS;
  const normalizedEmail = email.trim().toLowerCase();

  const ipFailures = db
    .select({ count: sql<number>`count(*)` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.ipAddress, ipAddress),
        eq(loginAttempts.succeeded, false),
        gte(loginAttempts.attemptedAt, cutoff)
      )
    )
    .get();

  if ((ipFailures?.count ?? 0) >= RATE_LIMIT_MAX_FAILURES) {
    return true;
  }

  const emailFailures = db
    .select({ count: sql<number>`count(*)` })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.email, normalizedEmail),
        eq(loginAttempts.succeeded, false),
        gte(loginAttempts.attemptedAt, cutoff)
      )
    )
    .get();

  return (emailFailures?.count ?? 0) >= RATE_LIMIT_MAX_FAILURES;
}

export function recordLoginAttempt(
  ipAddress: string,
  email: string,
  succeeded: boolean
): void {
  const db = getDb();
  db.insert(loginAttempts)
    .values({
      ipAddress,
      email: email.trim().toLowerCase(),
      attemptedAt: Date.now(),
      succeeded,
    })
    .run();
}

export function authenticateFounderCredentials(
  email: string,
  password: string
): { id: string; email: string; name: string; role: string } | null {
  // Ensure AUTH_SECRET is configured (fail-closed)
  getAuthSecret();

  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const user = db
    .select()
    .from(users)
    .where(eq(users.email, normalized))
    .get();

  if (!user) {
    verifyPasswordScrypt(password, DUMMY_PASSWORD_HASH);
    return null;
  }

  const valid = verifyPasswordScrypt(password, user.passwordHash);
  if (!valid) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export function createAdminSession(params: {
  userId: string;
  ipAddress: string;
  userAgent: string;
}): { signedCookieValue: string; expiresAt: number; sessionId: string } {
  const secret = getAuthSecret();
  const db = getDb();
  const now = Date.now();
  const expiresAt = now + SESSION_MAX_AGE_SEC * 1000;

  // Purge expired sessions opportunistically
  db.delete(sessions).where(sql`${sessions.expiresAt} <= ${now}`).run();

  const rawToken = generateOpaqueToken();
  const tokenHash = sha256Hex(rawToken);
  const sessionId = newId("ses");

  db.insert(sessions)
    .values({
      id: sessionId,
      tokenHash,
      userId: params.userId,
      ipAddress: params.ipAddress,
      userAgent: (params.userAgent || "unknown").slice(0, 300),
      expiresAt,
      createdAt: now,
    })
    .run();

  return {
    signedCookieValue: signCookieToken(rawToken, secret),
    expiresAt,
    sessionId,
  };
}

export function revokeSessionByCookie(signedValue: string | undefined): string | null {
  if (!signedValue) return null;
  try {
    const secret = getAuthSecret();
    const rawToken = verifySignedCookieToken(signedValue, secret);
    if (!rawToken) return null;
    const tokenHash = sha256Hex(rawToken);
    const db = getDb();
    const existing = db
      .select()
      .from(sessions)
      .where(eq(sessions.tokenHash, tokenHash))
      .get();
    if (existing) {
      db.delete(sessions).where(eq(sessions.id, existing.id)).run();
      return existing.userId;
    }
    return null;
  } catch {
    return null;
  }
}

export interface AuthenticatedAdmin {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  sessionId: string;
}

export function resolveSessionFromSignedCookie(
  signedValue: string | undefined
): AuthenticatedAdmin | null {
  if (!signedValue) return null;
  let secret: string;
  try {
    secret = getAuthSecret();
  } catch {
    return null;
  }

  const rawToken = verifySignedCookieToken(signedValue, secret);
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const db = getDb();
  const now = Date.now();

  const row = db
    .select({
      sessionId: sessions.id,
      userId: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .get();

  if (!row) return null;

  return {
    sessionId: row.sessionId,
    user: {
      id: row.userId,
      email: row.email,
      name: row.name,
      role: row.role,
    },
  };
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  const cookieStore = await cookies();
  const signed = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return resolveSessionFromSignedCookie(signed);
}

export function parseCookieHeader(
  cookieHeader: string | null,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return undefined;
}

export function requireAdminApi(
  req: Request
):
  | { ok: true; admin: AuthenticatedAdmin; ipAddress: string }
  | { ok: false; response: NextResponse } {
  if (!verifyCsrfOrigin(req)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "CSRF origin verification failed" },
        { status: 403 }
      ),
    };
  }

  const signed = parseCookieHeader(
    req.headers.get("cookie"),
    SESSION_COOKIE_NAME
  );
  const admin = resolveSessionFromSignedCookie(signed);
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return {
    ok: true,
    admin,
    ipAddress: extractClientIp(req.headers),
  };
}

export async function getServerIp(): Promise<string> {
  const h = await headers();
  return extractClientIp(h);
}
