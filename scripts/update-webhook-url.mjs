import fs from "node:fs";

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
const verifyToken = env.WHATSAPP_VERIFY_TOKEN;
const newUrl = "https://pioneer-atlantic-pam-session.trycloudflare.com/api/webhook";

console.log("Updating App Webhook to:", newUrl);

// Update app subscriptions for whatsapp_business_account
const appId = "2204351097103194";
const appSecret = env.WHATSAPP_APP_SECRET;
const appAccessToken = `${appId}|${appSecret}`;

const updateRes = await fetch(
  `https://graph.facebook.com/v25.0/${appId}/subscriptions`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      object: "whatsapp_business_account",
      callback_url: newUrl,
      verify_token: verifyToken,
      fields: ["messages", "message_template_status_update"],
      access_token: appAccessToken,
    }),
  },
);

const updateData = await updateRes.json();
console.log("Update subscription response:", JSON.stringify(updateData, null, 2));
