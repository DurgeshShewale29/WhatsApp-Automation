import "server-only";
import { getDb } from "@/lib/db/client";
import {
  addDays,
  addMonthsClamped,
  addYearsClamped,
  calculateReminderDates,
  getTodayISODate,
} from "@/lib/items/dates";
import type {
  CreateItemInput,
  GroupedItems,
  Item,
  Reminder,
  UpdateItemInput,
} from "@/lib/items/types";

function mapDbRowToItem(row: Record<string, unknown>): Item {
  return {
    id: String(row.id),
    userId: String(row.user_id ?? "default_user"),
    businessId: row.business_id ? String(row.business_id) : null,
    type: row.type as Item["type"],
    name: String(row.name),
    amount: row.amount !== null && row.amount !== undefined ? Number(row.amount) : null,
    dueDate: String(row.due_date),
    repeat: (row.repeat as Item["repeat"]) ?? "none",
    status: (row.status as Item["status"]) ?? "active",
    notes: row.notes ? String(row.notes) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function createItem(input: CreateItemInput): Promise<Item> {
  const name = input.name.trim();
  if (!name) {
    throw new Error("Item name is required");
  }
  if (!["bill", "subscription", "document"].includes(input.type)) {
    throw new Error("Invalid item type. Must be bill, subscription, or document");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) {
    throw new Error("Due date must be in YYYY-MM-DD format");
  }

  const repeat = input.repeat ?? "none";
  if (!["none", "monthly", "yearly"].includes(repeat)) {
    throw new Error("Invalid repeat interval. Must be none, monthly, or yearly");
  }

  const amount = input.amount !== undefined && input.amount !== null ? Number(input.amount) : null;
  if (amount !== null && (isNaN(amount) || amount < 0)) {
    throw new Error("Amount must be a positive number");
  }

  const userId = input.userId ?? "default_user";

  const { data: itemData, error: itemError } = await getDb()
    .from("items")
    .insert({
      user_id: userId,
      business_id: input.businessId ?? null,
      type: input.type,
      name,
      amount,
      due_date: input.dueDate,
      repeat,
      status: "active",
      notes: input.notes?.trim() ?? null,
    })
    .select()
    .single();

  if (itemError || !itemData) {
    throw new Error(`Failed to create item: ${itemError?.message ?? "unknown error"}`);
  }

  const item = mapDbRowToItem(itemData);

  // Generate reminders
  const reminderDates = calculateReminderDates(item.dueDate);
  if (reminderDates.length > 0) {
    const reminderRows = reminderDates.map((remindOn) => ({
      item_id: item.id,
      remind_on: remindOn,
      status: "pending",
    }));

    const { error: reminderError } = await getDb().from("reminders").insert(reminderRows);
    if (reminderError) {
      console.error("Failed to insert default reminders:", reminderError);
    }
  }

  return item;
}

export async function getActiveItems(userId = "default_user"): Promise<Item[]> {
  const { data, error } = await getDb()
    .from("items")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("due_date", { ascending: true });

  if (error) {
    throw new Error(`Failed to load items: ${error.message}`);
  }

  return (data ?? []).map(mapDbRowToItem);
}

export async function getGroupedItems(
  userId = "default_user",
  referenceDate?: string,
): Promise<GroupedItems> {
  const items = await getActiveItems(userId);
  const today = referenceDate ?? getTodayISODate();
  const weekFromToday = addDays(today, 7);

  const grouped: GroupedItems = {
    overdue: [],
    dueThisWeek: [],
    upcoming: [],
  };

  for (const item of items) {
    if (item.dueDate < today) {
      grouped.overdue.push(item);
    } else if (item.dueDate <= weekFromToday) {
      grouped.dueThisWeek.push(item);
    } else {
      grouped.upcoming.push(item);
    }
  }

  return grouped;
}

export async function markItemPaidOrRenewed(
  id: string,
  userId = "default_user",
): Promise<{ item: Item; advanced: boolean }> {
  const { data: currentData, error: fetchError } = await getDb()
    .from("items")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (fetchError || !currentData) {
    throw new Error("Item not found");
  }

  const currentItem = mapDbRowToItem(currentData);

  if (currentItem.repeat === "none") {
    // Mark as done
    const { data: updated, error: updateError } = await getDb()
      .from("items")
      .update({ status: "done", updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (updateError || !updated) {
      throw new Error(`Failed to mark item done: ${updateError?.message}`);
    }

    return { item: mapDbRowToItem(updated), advanced: false };
  }

  // Advance repeat item
  const newDueDate =
    currentItem.repeat === "monthly"
      ? addMonthsClamped(currentItem.dueDate, 1)
      : addYearsClamped(currentItem.dueDate, 1);

  const { data: updated, error: updateError } = await getDb()
    .from("items")
    .update({
      due_date: newDueDate,
      status: "active",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (updateError || !updated) {
    throw new Error(`Failed to advance repeat date: ${updateError?.message}`);
  }

  // Clear existing pending reminders and generate new ones
  await getDb().from("reminders").delete().eq("item_id", id).eq("status", "pending");

  const newReminderDates = calculateReminderDates(newDueDate);
  if (newReminderDates.length > 0) {
    const reminderRows = newReminderDates.map((remindOn) => ({
      item_id: id,
      remind_on: remindOn,
      status: "pending",
    }));
    await getDb().from("reminders").insert(reminderRows);
  }

  return { item: mapDbRowToItem(updated), advanced: true };
}

export async function updateItem(
  id: string,
  input: UpdateItemInput,
  userId = "default_user",
): Promise<Item> {
  const updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (input.name !== undefined) updateData.name = input.name.trim();
  if (input.type !== undefined) updateData.type = input.type;
  if (input.amount !== undefined) updateData.amount = input.amount;
  if (input.dueDate !== undefined) updateData.due_date = input.dueDate;
  if (input.repeat !== undefined) updateData.repeat = input.repeat;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.notes !== undefined) updateData.notes = input.notes?.trim() ?? null;

  const { data, error } = await getDb()
    .from("items")
    .update(updateData)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to update item: ${error?.message}`);
  }

  const updatedItem = mapDbRowToItem(data);

  if (input.dueDate) {
    // Recalculate pending reminders
    await getDb().from("reminders").delete().eq("item_id", id).eq("status", "pending");
    const reminderDates = calculateReminderDates(updatedItem.dueDate);
    if (reminderDates.length > 0) {
      const rows = reminderDates.map((d) => ({
        item_id: id,
        remind_on: d,
        status: "pending",
      }));
      await getDb().from("reminders").insert(rows);
    }
  }

  return updatedItem;
}

export async function deleteItem(id: string, userId = "default_user"): Promise<void> {
  const { error } = await getDb().from("items").delete().eq("id", id).eq("user_id", userId);
  if (error) {
    throw new Error(`Failed to delete item: ${error.message}`);
  }
}

export async function getRemindersForItem(itemId: string): Promise<Reminder[]> {
  const { data, error } = await getDb()
    .from("reminders")
    .select("*")
    .eq("item_id", itemId)
    .order("remind_on", { ascending: true });

  if (error) {
    throw new Error(`Failed to get reminders: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    itemId: String(row.item_id),
    remindOn: String(row.remind_on),
    status: row.status as Reminder["status"],
    createdAt: String(row.created_at),
  }));
}
