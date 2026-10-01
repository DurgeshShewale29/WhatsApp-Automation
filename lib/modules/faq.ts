import type { BusinessModule } from "@/lib/modules";

const DEFAULT_AUTO_REPLY = "Thanks for your message. We will get back to you shortly.";

export function readAutoReply(settings: Record<string, unknown>): string {
  const configured = settings.autoReply;
  if (typeof configured === "string" && configured.trim()) {
    return configured;
  }
  return DEFAULT_AUTO_REPLY;
}

export const faqModule: BusinessModule = {
  id: "faq",
  async handle(message) {
    return { text: readAutoReply(message.settings) };
  },
};
