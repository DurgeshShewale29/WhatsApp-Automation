import { NextRequest, NextResponse } from "next/server";
import { handleWhatsAppCommand } from "@/lib/whatsapp/commands";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const text = typeof body.message === "string" ? body.message : "";
    const userId = typeof body.userId === "string" ? body.userId : "default_user";

    if (!text.trim()) {
      return NextResponse.json({ error: "Message cannot be empty" }, { status: 400 });
    }

    const reply = await handleWhatsAppCommand(text, userId);
    return NextResponse.json({ reply });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Simulator error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
