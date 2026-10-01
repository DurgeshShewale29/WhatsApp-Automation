import type { NextRequest } from "next/server";
import { handleIncomingTextMessage } from "@/lib/modules/handle-incoming";
import { parseIncomingTextMessages } from "@/lib/whatsapp/incoming";
import {
  isValidVerifyToken,
  isValidWebhookSignature,
} from "@/lib/whatsapp/verify";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");

  console.log("[WEBHOOK GET] mode:", mode, "token:", token);

  if (mode === "subscribe" && challenge && isValidVerifyToken(token)) {
    console.log("[WEBHOOK GET] Verified successfully!");
    return new Response(challenge, { status: 200 });
  }

  console.warn("[WEBHOOK GET] Verification failed!");
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: NextRequest) {
  console.log("\n============================================");
  console.log("[WEBHOOK POST] Incoming request from Meta at", new Date().toLocaleTimeString());

  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  console.log("[WEBHOOK POST] Signature header:", signature);

  if (!isValidWebhookSignature(rawBody, signature)) {
    console.warn("[WEBHOOK POST] ❌ Signature verification failed! Check WHATSAPP_APP_SECRET in .env");
    return new Response("Unauthorized", { status: 401 });
  }

  console.log("[WEBHOOK POST] Signature verified!");

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
    console.log("[WEBHOOK POST] Raw payload:", JSON.stringify(payload, null, 2));
  } catch (err) {
    console.error("[WEBHOOK POST] Failed to parse JSON:", err);
    return new Response("OK", { status: 200 });
  }

  // Check if this is a message delivery status update (e.g. sent, delivered, failed)
  const entry = payload?.entry?.[0];
  const change = entry?.changes?.[0];
  const statuses = change?.value?.statuses;
  if (Array.isArray(statuses) && statuses.length > 0) {
    for (const status of statuses) {
      console.log(`[WEBHOOK STATUS] Message ${status.id} -> ${status.status} (recipient: ${status.recipient_id})`);
      if (status.errors) {
        console.error(`[WEBHOOK STATUS ERROR] Details:`, JSON.stringify(status.errors, null, 2));
      }
    }
  }

  const parsedMessages = parseIncomingTextMessages(payload);
  console.log("[WEBHOOK POST] Found parsed text messages:", parsedMessages.length);

  for (const message of parsedMessages) {
    console.log("[WEBHOOK POST] Handling message:", message.messageText, "from:", message.senderNumber);
    try {
      await handleIncomingTextMessage(message);
      console.log("[WEBHOOK POST] Successfully processed message!");
    } catch (err) {
      console.error("[WEBHOOK POST] ❌ Error handling message:", err);
    }
  }

  console.log("============================================\n");
  return new Response("OK", { status: 200 });
}
