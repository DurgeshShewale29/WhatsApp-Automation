import "server-only";
import {
  findBusinessByPhoneNumberId,
  insertMessage,
  upsertCustomer,
} from "@/lib/db/conversations";
import { resolveReply } from "@/lib/modules";
import type { IncomingTextMessage } from "@/lib/whatsapp/incoming";
import { sendTextMessage } from "@/lib/whatsapp/send";

export async function handleIncomingTextMessage(
  message: IncomingTextMessage,
): Promise<void> {
  const business = await findBusinessByPhoneNumberId(message.phoneNumberId);
  if (!business) {
    console.log({ phone_number_id: message.phoneNumberId, business: "not_found" });
    return;
  }

  const customerId = await upsertCustomer({
    businessId: business.id,
    whatsappNumber: message.senderNumber,
    name: message.senderName,
  });

  await insertMessage({
    businessId: business.id,
    customerId,
    direction: "inbound",
    body: message.messageText,
  });

  const replyText = await resolveReply({
    businessId: business.id,
    from: message.senderNumber,
    text: message.messageText,
    settings: business.settings,
  });

  await sendTextMessage({
    phoneNumberId: business.phoneNumberId,
    to: message.senderNumber,
    body: replyText,
  });

  await insertMessage({
    businessId: business.id,
    customerId,
    direction: "outbound",
    body: replyText,
  });
}
