import fs from "node:fs";

// Simple env loader
const envContent = fs.readFileSync(".env", "utf8");
const env = {};
for (const line of envContent.split("\n")) {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] || "";
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
    env[match[1]] = value.trim();
  }
}

const token = env.WHATSAPP_ACCESS_TOKEN;
const wabaId = env.WHATSAPP_BUSINESS_ACCOUNT_ID;
const phoneId = env.WHATSAPP_PHONE_NUMBER_ID;

console.log("Checking WhatsApp Cloud API Configuration...");
console.log("WABA ID:", wabaId);
console.log("Phone Number ID:", phoneId);
console.log("Token length:", token ? token.length : 0);

if (!token || !wabaId) {
  console.error("Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_BUSINESS_ACCOUNT_ID in .env");
  process.exit(1);
}

// 1. Check subscribed apps for this WABA
const getSubUrl = `https://graph.facebook.com/v25.0/${wabaId}/subscribed_apps?access_token=${token}`;
console.log("\nChecking subscribed apps on WABA...");
const getSubRes = await fetch(getSubUrl);
const subData = await getSubRes.json();
console.log("Subscribed apps response:", JSON.stringify(subData, null, 2));

// 2. If not subscribed or empty, subscribe now!
console.log("\nEnsuring WABA is subscribed to this app's webhook...");
const postSubUrl = `https://graph.facebook.com/v25.0/${wabaId}/subscribed_apps`;
const postSubRes = await fetch(postSubUrl, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
});
const postSubData = await postSubRes.json();
console.log("Subscribe WABA response:", JSON.stringify(postSubData, null, 2));
