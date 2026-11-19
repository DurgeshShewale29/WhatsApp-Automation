import { NextRequest, NextResponse } from "next/server";
import { deleteItem, markItemPaidOrRenewed, updateItem } from "@/lib/items/service";

export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await ctx.params;
    const body = await request.json();
    const userId = request.nextUrl.searchParams.get("userId") ?? "default_user";

    if (body.action === "mark_paid" || body.action === "mark_done") {
      const result = await markItemPaidOrRenewed(id, userId);
      return NextResponse.json(result);
    }

    const updated = await updateItem(id, body, userId);
    return NextResponse.json(updated);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Update failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await ctx.params;
    const userId = request.nextUrl.searchParams.get("userId") ?? "default_user";

    await deleteItem(id, userId);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
