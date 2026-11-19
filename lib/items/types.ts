export type ItemType = "bill" | "subscription" | "document";
export type ItemRepeat = "none" | "monthly" | "yearly";
export type ItemStatus = "active" | "done";

export type Item = {
  id: string;
  userId: string;
  businessId?: string | null;
  type: ItemType;
  name: string;
  amount?: number | null;
  dueDate: string; // YYYY-MM-DD
  repeat: ItemRepeat;
  status: ItemStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ReminderStatus = "pending" | "shown" | "sent" | "due";

export type Reminder = {
  id: string;
  itemId: string;
  remindOn: string; // YYYY-MM-DD
  status: ReminderStatus;
  createdAt: string;
};

export type CreateItemInput = {
  userId?: string;
  businessId?: string;
  type: ItemType;
  name: string;
  amount?: number | null;
  dueDate: string;
  repeat?: ItemRepeat;
  notes?: string | null;
};

export type UpdateItemInput = Partial<{
  type: ItemType;
  name: string;
  amount: number | null;
  dueDate: string;
  repeat: ItemRepeat;
  status: ItemStatus;
  notes: string | null;
}>;

export type GroupedItems = {
  overdue: Item[];
  dueThisWeek: Item[];
  upcoming: Item[];
};
