export type IncomingTextMessage = {
  senderNumber: string;
  senderName?: string;
  messageText: string;
  phoneNumberId: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function contactName(value: Record<string, unknown>, senderNumber: string): string | undefined {
  if (!Array.isArray(value.contacts)) {
    return undefined;
  }

  for (const contact of value.contacts) {
    if (!isRecord(contact) || contact.wa_id !== senderNumber || !isRecord(contact.profile)) {
      continue;
    }
    if (typeof contact.profile.name !== "string") {
      continue;
    }
    const name = contact.profile.name.trim();
    if (name) {
      return name;
    }
  }

  return undefined;
}

export function parseIncomingTextMessages(payload: unknown): IncomingTextMessage[] {
  if (!isRecord(payload) || !Array.isArray(payload.entry)) {
    return [];
  }

  const messages: IncomingTextMessage[] = [];

  for (const entry of payload.entry) {
    if (!isRecord(entry) || !Array.isArray(entry.changes)) {
      continue;
    }

    for (const change of entry.changes) {
      if (!isRecord(change) || !isRecord(change.value)) {
        continue;
      }

      const metadata = change.value.metadata;
      const phoneNumberId = isRecord(metadata) ? metadata.phone_number_id : undefined;
      const incoming = change.value.messages;
      if (typeof phoneNumberId !== "string" || !Array.isArray(incoming)) {
        continue;
      }

      for (const message of incoming) {
        if (!isRecord(message) || typeof message.from !== "string") {
          continue;
        }
        const text = message.text;
        const messageText = isRecord(text) ? text.body : undefined;
        if (typeof messageText !== "string") {
          continue;
        }

        messages.push({
          senderNumber: message.from,
          senderName: contactName(change.value, message.from),
          messageText,
          phoneNumberId,
        });
      }
    }
  }

  return messages;
}
