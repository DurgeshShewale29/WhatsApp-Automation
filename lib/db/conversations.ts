import "server-only";
import { getDb } from "@/lib/db/client";

export type BusinessRecord = {
  id: string;
  phoneNumberId: string;
  settings: Record<string, unknown>;
};

function asSettings(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export async function findBusinessByPhoneNumberId(
  phoneNumberId: string,
): Promise<BusinessRecord | null> {
  const { data, error } = await getDb()
    .from("businesses")
    .select("id, settings, whatsapp_phone_number_id")
    .eq("whatsapp_phone_number_id", phoneNumberId)
    .maybeSingle();

  if (error) {
    throw new Error("Business lookup failed");
  }
  if (data && typeof data.id === "string" && typeof data.whatsapp_phone_number_id === "string") {
    return {
      id: data.id,
      phoneNumberId: data.whatsapp_phone_number_id,
      settings: asSettings(data.settings),
    };
  }

  // Auto-provision default business row if not found
  const { data: created, error: createError } = await getDb()
    .from("businesses")
    .insert({
      name: "Life Admin",
      whatsapp_phone_number_id: phoneNumberId,
      settings: {},
    })
    .select("id, settings, whatsapp_phone_number_id")
    .single();

  if (createError || !created) {
    console.error("Failed to auto-provision business record:", createError);
    return null;
  }

  return {
    id: created.id,
    phoneNumberId: created.whatsapp_phone_number_id,
    settings: asSettings(created.settings),
  };
}

export async function upsertCustomer(input: {
  businessId: string;
  whatsappNumber: string;
  name?: string;
}): Promise<string> {
  const row: {
    business_id: string;
    whatsapp_number: string;
    name?: string;
  } = {
    business_id: input.businessId,
    whatsapp_number: input.whatsappNumber,
  };
  if (input.name) {
    row.name = input.name;
  }

  const { data, error } = await getDb()
    .from("customers")
    .upsert(row, { onConflict: "business_id,whatsapp_number" })
    .select("id, business_id")
    .single();

  if (error || !data || data.business_id !== input.businessId || typeof data.id !== "string") {
    throw new Error("Customer save failed");
  }

  return data.id;
}

export async function insertMessage(input: {
  businessId: string;
  customerId: string;
  direction: "inbound" | "outbound";
  body: string;
}): Promise<void> {
  const { error } = await getDb().from("messages").insert({
    business_id: input.businessId,
    customer_id: input.customerId,
    direction: input.direction,
    body: input.body,
  });

  if (error) {
    throw new Error("Message save failed");
  }
}
