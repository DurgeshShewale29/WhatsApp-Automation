import { addDays } from "@/lib/items/dates";
import type { Item } from "@/lib/items/types";

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function toIcsDateOnly(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

/**
 * Generates an RFC 5545 standard .ics file string for an array of items.
 * Includes VALARM reminders 7 days and 1 day prior.
 */
export function generateIcs(items: Item[]): string {
  const now = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Life Admin Autopilot//NONSGML v1.0//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Life Admin Autopilot",
  ];

  for (const item of items) {
    const startDate = toIcsDateOnly(item.dueDate);
    const endDate = toIcsDateOnly(addDays(item.dueDate, 1));
    const amountStr = item.amount ? ` ($${item.amount.toFixed(2)})` : "";
    const summary = escapeIcsText(`${item.name}${amountStr} Due`);
    const notesStr = item.notes ? ` Notes: ${item.notes}` : "";
    const description = escapeIcsText(
      `Life Admin Autopilot deadline for ${item.name}. Type: ${item.type}. Repeat: ${item.repeat}.${notesStr}`,
    );

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:lifeadmin-${item.id}@autopilot`);
    lines.push(`DTSTAMP:${now}`);
    lines.push(`DTSTART;VALUE=DATE:${startDate}`);
    lines.push(`DTEND;VALUE=DATE:${endDate}`);
    lines.push(`SUMMARY:${summary}`);
    lines.push(`DESCRIPTION:${description}`);
    lines.push("STATUS:CONFIRMED");

    // 7 days prior alarm
    lines.push("BEGIN:VALARM");
    lines.push("TRIGGER:-P7D");
    lines.push("ACTION:DISPLAY");
    lines.push(`DESCRIPTION:Reminder: ${summary} in 7 days`);
    lines.push("END:VALARM");

    // 1 day prior alarm
    lines.push("BEGIN:VALARM");
    lines.push("TRIGGER:-P1D");
    lines.push("ACTION:DISPLAY");
    lines.push(`DESCRIPTION:Reminder: ${summary} tomorrow`);
    lines.push("END:VALARM");

    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  return lines.join("\r\n");
}
