import { NextRequest, NextResponse } from "next/server";
import { createItem, getGroupedItems } from "@/lib/items/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get("userId") ?? "default_user";
    const grouped = await getGroupedItems(userId);
    return NextResponse.json(grouped);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const item = await createItem({
      userId: body.userId,
      businessId: body.businessId,
      type: body.type,
      name: body.name,
      amount: body.amount,
      dueDate: body.dueDate,
      repeat: body.repeat,
      notes: body.notes,
    });
    return NextResponse.json(item, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Validation or save error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
