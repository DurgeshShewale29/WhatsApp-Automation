import type { BusinessModule } from "@/lib/modules";
import { handleWhatsAppCommand } from "@/lib/whatsapp/commands";

export const lifeAdminModule: BusinessModule = {
  id: "reminders",
  async handle(message) {
    // Single-user MVP: share "default_user" so WhatsApp & web dashboard are in perfect sync
    const reply = await handleWhatsAppCommand(message.text, "default_user");
    return { text: reply };
  },
};

