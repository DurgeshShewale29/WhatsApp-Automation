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
const msgId = "wamid.HBgMOTE5OTc1MzQwNTM5FQIAERgSREE1MTA4NTA4QzMxODgzQTQ5AA==";

console.log("Checking message status for:", msgId);

const res = await fetch(
  `https://graph.facebook.com/v25.0/${msgId}?access_token=${token}`,
);
const data = await res.json();
console.log("Status query response:", JSON.stringify(data, null, 2));
