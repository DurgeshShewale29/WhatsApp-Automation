import { faqModule, readAutoReply } from "@/lib/modules/faq";
import { lifeAdminModule } from "@/lib/modules/life-admin";

export const MODULE_IDS = [
  "faq",
  "bookings",
  "orders",
  "reminders",
  "broadcasts",
  "leads",
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];

export type BusinessId = string;

export type InboundMessage = {
  businessId: BusinessId;
  from: string;
  text: string;
  settings: Record<string, unknown>;
};

export type ModuleReply = {
  text: string;
};

export type BusinessModule = {
  id: ModuleId;
  handle: (message: InboundMessage) => Promise<ModuleReply | null>;
};

export const modules: BusinessModule[] = [lifeAdminModule, faqModule];

function enabledModuleIds(settings: Record<string, unknown>): ModuleId[] | null {
  const configured = settings.enabledModules;
  if (!Array.isArray(configured)) {
    return null;
  }

  return configured.filter((id): id is ModuleId =>
    MODULE_IDS.includes(id as ModuleId),
  );
}

export async function resolveReply(message: InboundMessage): Promise<string> {
  const enabled = enabledModuleIds(message.settings);
  const active =
    enabled === null
      ? modules
      : modules.filter((businessModule) => enabled.includes(businessModule.id));

  for (const businessModule of active) {
    const reply = await businessModule.handle(message);
    const text = reply?.text.trim();
    if (text) {
      return text;
    }
  }

  return readAutoReply(message.settings);
}
