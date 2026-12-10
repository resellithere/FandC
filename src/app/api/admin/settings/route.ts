import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { hashPasswordScrypt, verifyPasswordScrypt } from "@/lib/crypto";
import { saveSiteSettings } from "@/lib/settings";
import {
  passwordChangeSchema,
  siteSettingsUpdateSchema,
} from "@/lib/validators";

export async function PUT(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = siteSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings payload" },
      { status: 400 }
    );
  }

  saveSiteSettings({
    announcement: {
      enabled: parsed.data.announcement.enabled,
      text: parsed.data.announcement.text,
      linkLabel: parsed.data.announcement.linkLabel || "",
      linkHref: parsed.data.announcement.linkHref || "",
    },
    hero: parsed.data.hero,
    founder: parsed.data.founder,
  });

  logAuditEvent({
    actorId: guard.admin.user.id,
    action: "SETTINGS_UPDATE",
    targetType: "site_settings",
    targetId: "global",
    ipAddress: guard.ipAddress,
    metadata: { announcementEnabled: parsed.data.announcement.enabled },
  });

  revalidatePath("/", "layout");
  revalidatePath("/about");

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = passwordChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid password input" },
      { status: 400 }
    );
  }

  const db = getDb();
  const user = db
    .select()
    .from(users)
    .where(eq(users.id, guard.admin.user.id))
    .get();
  if (!user) {
    return NextResponse.json({ error: "User record missing" }, { status: 404 });
  }

  const validCurrent = verifyPasswordScrypt(
    parsed.data.currentPassword,
    user.passwordHash
  );
  if (!validCurrent) {
    logAuditEvent({
      actorId: user.id,
      action: "PASSWORD_ROTATE_FAIL",
      targetType: "user",
      targetId: user.id,
      ipAddress: guard.ipAddress,
    });
    return NextResponse.json(
      { error: "Current password is incorrect" },
      { status: 401 }
    );
  }

  const nextHash = hashPasswordScrypt(parsed.data.newPassword);
  db.update(users)
    .set({ passwordHash: nextHash })
    .where(eq(users.id, user.id))
    .run();

  logAuditEvent({
    actorId: user.id,
    action: "PASSWORD_ROTATE_OK",
    targetType: "user",
    targetId: user.id,
    ipAddress: guard.ipAddress,
  });

  return NextResponse.json({ ok: true });
}
