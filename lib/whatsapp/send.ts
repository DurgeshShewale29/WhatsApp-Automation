import "server-only";

const GRAPH_API_VERSION = "v25.0";

export async function sendTextMessage(input: {
  phoneNumberId: string;
  to: string;
  body: string;
}): Promise<void> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!accessToken) {
    console.log(`[MOCK WHATSAPP OUTBOUND] to: ${input.to} (phoneId: ${input.phoneNumberId})`);
    console.log(`[MOCK BODY]:\n${input.body}`);
    return;
  }

  console.log(`[WHATSAPP SEND] Sending reply to: ${input.to}...`);

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${input.phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: input.to,
        type: "text",
        text: {
          preview_url: false,
          body: input.body,
        },
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[WHATSAPP SEND] ❌ Failed with status ${response.status}:`, errorText);
    throw new Error(`WhatsApp send failed with status ${response.status}`);
  }

  const result = await response.json();
  console.log(`[WHATSAPP SEND] ✅ Successfully sent! Message ID:`, result.messages?.[0]?.id);
}
