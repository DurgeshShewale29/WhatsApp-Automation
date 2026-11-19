import {
  addDays,
  getTodayISODate,
  parseISODate,
} from "@/lib/items/dates";
import {
  createItem,
  getActiveItems,
  getGroupedItems,
  markItemPaidOrRenewed,
} from "@/lib/items/service";
import type { ItemRepeat, ItemType } from "@/lib/items/types";

const MONTH_NAMES: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

export function parseDateExpression(expr: string, referenceDateStr?: string): string | null {
  const clean = expr.trim().toLowerCase();
  const today = referenceDateStr ?? getTodayISODate();

  if (clean === "today") return today;
  if (clean === "tomorrow") return addDays(today, 1);
  if (clean === "next week") return addDays(today, 7);

  // Match YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return clean;
  }

  // Match DD-MM-YYYY or DD/MM/YYYY
  const ddmmyyyy = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (ddmmyyyy) {
    const day = String(Number(ddmmyyyy[1])).padStart(2, "0");
    const month = String(Number(ddmmyyyy[2])).padStart(2, "0");
    const year = ddmmyyyy[3];
    return `${year}-${month}-${day}`;
  }

  // Match "15 Nov", "15th November", "Nov 15", "November 15 2026"
  const dayMonthRegex = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)(?:\s+(\d{4}))?$/;
  const monthDayRegex = /^([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?$/;

  let dayNum: number | undefined;
  let monthStr: string | undefined;
  let yearNum: number | undefined;

  const dmMatch = clean.match(dayMonthRegex);
  if (dmMatch) {
    dayNum = Number(dmMatch[1]);
    monthStr = dmMatch[2];
    yearNum = dmMatch[3] ? Number(dmMatch[3]) : undefined;
  } else {
    const mdMatch = clean.match(monthDayRegex);
    if (mdMatch) {
      monthStr = mdMatch[1];
      dayNum = Number(mdMatch[2]);
      yearNum = mdMatch[3] ? Number(mdMatch[3]) : undefined;
    }
  }

  if (dayNum !== undefined && monthStr && MONTH_NAMES[monthStr]) {
    const monthNum = MONTH_NAMES[monthStr];
    const todayDate = parseISODate(today);
    const currentYear = todayDate.getUTCFullYear();
    const targetYear = yearNum ?? currentYear;

    let candidate = `${targetYear}-${String(monthNum).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;

    // If no explicit year was supplied and the date has already passed this year, roll over to next year
    if (!yearNum && candidate < today) {
      candidate = `${targetYear + 1}-${String(monthNum).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    }
    return candidate;
  }

  return null;
}

function inferType(name: string): ItemType {
  const lower = name.toLowerCase();
  if (
    lower.includes("passport") ||
    lower.includes("license") ||
    lower.includes("licence") ||
    lower.includes("insurance") ||
    lower.includes("warranty") ||
    lower.includes("id card") ||
    lower.includes("visa")
  ) {
    return "document";
  }
  if (
    lower.includes("netflix") ||
    lower.includes("spotify") ||
    lower.includes("prime") ||
    lower.includes("subscription") ||
    lower.includes("gym") ||
    lower.includes("youtube") ||
    lower.includes("cloud")
  ) {
    return "subscription";
  }
  return "bill";
}

export async function handleWhatsAppCommand(
  rawText: string,
  userId = "default_user",
): Promise<string> {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // 1. Help command
  if (lower === "help" || lower === "commands" || lower === "hi" || lower === "hello") {
    return (
      "👋 *Life Admin Autopilot Bot*\n\n" +
      "Manage your bills, subscriptions & renewals with quick commands:\n\n" +
      "➕ *Add an item:*\n" +
      "• `add Netflix 649 on 15 Nov monthly`\n" +
      "• `add Electricity 1200 on 25 Nov`\n" +
      "• `add Passport on 2030-05-10 yearly`\n\n" +
      "📋 *View deadlines:*\n" +
      "• `due` or `list`\n\n" +
      "✅ *Mark paid or renewed:*\n" +
      "• `done <name>` (e.g. `done Netflix`)\n"
    );
  }

  // 2. List / Due command
  if (lower === "list" || lower === "due" || lower === "items" || lower === "status") {
    const grouped = await getGroupedItems(userId);
    const totalCount =
      grouped.overdue.length + grouped.dueThisWeek.length + grouped.upcoming.length;

    if (totalCount === 0) {
      return "🎉 You have no pending items or upcoming deadlines!\n\nTo add one, send:\n`add Netflix 649 on 15 Nov monthly`";
    }

    const lines: string[] = ["📋 *Your Life Admin Deadlines:*\n"];

    if (grouped.overdue.length > 0) {
      lines.push("🚨 *OVERDUE:*");
      for (const item of grouped.overdue) {
        const amt = item.amount ? ` ($${item.amount.toFixed(2)})` : "";
        lines.push(`• *${item.name}*${amt} — Due ${item.dueDate}`);
      }
      lines.push("");
    }

    if (grouped.dueThisWeek.length > 0) {
      lines.push("⚠️ *DUE THIS WEEK:*");
      for (const item of grouped.dueThisWeek) {
        const amt = item.amount ? ` ($${item.amount.toFixed(2)})` : "";
        lines.push(`• *${item.name}*${amt} — Due ${item.dueDate}`);
      }
      lines.push("");
    }

    if (grouped.upcoming.length > 0) {
      lines.push("📅 *UPCOMING:*");
      for (const item of grouped.upcoming.slice(0, 5)) {
        const amt = item.amount ? ` ($${item.amount.toFixed(2)})` : "";
        lines.push(`• *${item.name}*${amt} — Due ${item.dueDate}`);
      }
      if (grouped.upcoming.length > 5) {
        lines.push(`_...and ${grouped.upcoming.length - 5} more on your web dashboard._`);
      }
    }

    return lines.join("\n");
  }

  // 3. Done / Paid command: `done <name>` or `paid <name>`
  if (lower.startsWith("done ") || lower.startsWith("paid ") || lower.startsWith("renewed ")) {
    const query = text.replace(/^(done|paid|renewed)\s+/i, "").trim().toLowerCase();
    const activeItems = await getActiveItems(userId);

    const match = activeItems.find(
      (item) =>
        item.name.toLowerCase() === query ||
        item.name.toLowerCase().includes(query),
    );

    if (!match) {
      return `❌ Could not find an active item matching "${query}". Send \`list\` to see active deadlines.`;
    }

    const result = await markItemPaidOrRenewed(match.id, userId);
    if (result.advanced) {
      return `✅ Marked *${result.item.name}* as paid/renewed!\nNext due date advanced to *${result.item.dueDate}* (Repeats ${result.item.repeat}).`;
    } else {
      return `✅ Marked *${result.item.name}* as done!`;
    }
  }

  // 4. Add command: `add <name> [<amount>] on <date> [<repeat>]`
  if (lower.startsWith("add ")) {
    const payload = text.slice(4).trim();
    const onIndex = payload.toLowerCase().lastIndexOf(" on ");

    if (onIndex === -1) {
      return (
        "⚠️ Format not recognized. Please include `on <date>`:\n" +
        "Example: `add Netflix 649 on 15 Nov monthly`"
      );
    }

    const itemPart = payload.slice(0, onIndex).trim();
    let datePart = payload.slice(onIndex + 4).trim();

    // Check if repeat keyword is attached at the end of datePart
    let repeat: ItemRepeat = "none";
    if (/\bmonthly$/i.test(datePart)) {
      repeat = "monthly";
      datePart = datePart.replace(/\bmonthly$/i, "").trim();
    } else if (/\byearly$/i.test(datePart)) {
      repeat = "yearly";
      datePart = datePart.replace(/\byearly$/i, "").trim();
    }

    const parsedDate = parseDateExpression(datePart);
    if (!parsedDate) {
      return (
        `⚠️ Could not understand the date "${datePart}".\n` +
        "Try formats like: `15 Nov`, `tomorrow`, `next week`, or `2026-11-25`."
      );
    }

    // Parse name and amount from itemPart
    // e.g. "Netflix 649", "Electricity bill 1200", "Passport"
    const words = itemPart.split(/\s+/);
    let amount: number | null = null;
    let name = itemPart;

    if (words.length > 1) {
      const lastWord = words[words.length - 1];
      const parsedAmount = Number(lastWord);
      if (!isNaN(parsedAmount) && parsedAmount > 0) {
        amount = parsedAmount;
        name = words.slice(0, -1).join(" ");
      }
    }

    const type = inferType(name);

    try {
      const item = await createItem({
        userId,
        name,
        amount,
        type,
        dueDate: parsedDate,
        repeat,
      });

      const amountStr = item.amount ? ` ($${item.amount.toFixed(2)})` : "";
      const repeatStr = item.repeat !== "none" ? ` (Repeats ${item.repeat})` : "";

      return (
        `✅ Saved *${item.name}*${amountStr}!\n` +
        `• Category: ${item.type}\n` +
        `• Due Date: ${item.dueDate}${repeatStr}\n` +
        `• Reminders: set automatically (7 days, 1 day, and on due date)`
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Save failed";
      return `❌ Could not save item: ${message}`;
    }
  }

  // Default fallback
  return (
    `🤖 I didn't recognize that command.\n\n` +
    `Try:\n` +
    `• \`add Netflix 649 on 15 Nov monthly\`\n` +
    `• \`due\` or \`list\`\n` +
    `• \`done <name>\`\n` +
    `• \`help\``
  );
}
