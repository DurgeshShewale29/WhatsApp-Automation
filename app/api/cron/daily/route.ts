import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { getTodayISODate } from "@/lib/items/dates";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}

async function handleCron(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const querySecret = request.nextUrl.searchParams.get("secret");

  if (cronSecret) {
    const isAuthorized =
      authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret;
    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const today = getTodayISODate();

    // Find pending reminders due today or earlier
    const { data: reminders, error: fetchError } = await getDb()
      .from("reminders")
      .select("id, item_id, remind_on, status, items(id, name, type, amount, due_date, user_id)")
      .lte("remind_on", today)
      .eq("status", "pending");

    if (fetchError) {
      throw new Error(`Failed to fetch pending reminders: ${fetchError.message}`);
    }

    const pendingList = reminders ?? [];

    if (pendingList.length > 0) {
      const ids = pendingList.map((r) => r.id);
      const { error: updateError } = await getDb()
        .from("reminders")
        .update({ status: "due" })
        .in("id", ids);

      if (updateError) {
        throw new Error(`Failed to update reminder statuses: ${updateError.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      date: today,
      processed: pendingList.length,
      itemsDue: pendingList.map((r) => ({
        reminderId: r.id,
        remindOn: r.remind_on,
        item: r.items,
      })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Cron processing error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
