import fs from "node:fs";

// 1. Read .env
const env = Object.fromEntries(
  fs
    .readFileSync(".env", "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const [k, ...v] = l.split("=");
      return [k.trim(), v.join("=").trim().replace(/^['"]|['"]$/g, "")];
    }),
);

const token = env.WHATSAPP_ACCESS_TOKEN;
const phoneId = env.WHATSAPP_PHONE_NUMBER_ID;
const wabaId = env.WHATSAPP_BUSINESS_ACCOUNT_ID;
const secret = env.WHATSAPP_APP_SECRET;

console.log("=== 1. VERIFYING META CREDENTIALS IN .ENV ===");
console.log("Phone Number ID:", phoneId);
console.log("WABA ID:", wabaId);
console.log("Token length:", token ? token.length : 0);
console.log("Secret length:", secret ? secret.length : 0);

// Test 1: Validate Token against Graph API
const phoneCheck = await fetch(
  `https://graph.facebook.com/v25.0/${phoneId}?access_token=${token}`,
);
const phoneData = await phoneCheck.json();
console.log("\nToken & Phone Verification Result:");
console.log("HTTP Status:", phoneCheck.status);
console.log(JSON.stringify(phoneData, null, 2));

// Test 2: Ensure WABA Subscribed Apps
const subRes = await fetch(
  `https://graph.facebook.com/v25.0/${wabaId}/subscribed_apps`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  },
);
const subData = await subRes.json();
console.log("\nSubscription Check Result:");
console.log("HTTP Status:", subRes.status);
console.log(JSON.stringify(subData, null, 2));
