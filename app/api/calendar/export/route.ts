import { NextRequest, NextResponse } from "next/server";
import { generateIcs } from "@/lib/calendar/ics";
import { getActiveItems } from "@/lib/items/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get("userId") ?? "default_user";
    const items = await getActiveItems(userId);
    const icsContent = generateIcs(items);

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="life-admin-reminders.ics"',
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Export failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
