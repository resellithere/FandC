import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { renderSanitizedMarkdown } from "@/lib/markdown";
import { markdownPreviewSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const guard = requireAdminApi(req);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = markdownPreviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid markdown payload" }, { status: 400 });
  }

  const html = await renderSanitizedMarkdown(parsed.data.markdown);
  return NextResponse.json({ html });
}
