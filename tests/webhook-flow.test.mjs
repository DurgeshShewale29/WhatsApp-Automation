import fs from 'fs';

// Read .env manually
const envContent = fs.readFileSync('.env', 'utf8');
for (const line of envContent.split('\n')) {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let val = match[2] || '';
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    process.env[match[1]] = val.trim();
  }
}

async function runUnitTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING COMPREHENSIVE UNIT & INTEGRATION TESTS');
  console.log('====================================================\n');

  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const userPhone = '919975340539';

  console.log(`Config: PhoneID=${phoneId}, UserPhone=${userPhone}, TokenLength=${token?.length}`);

  // TEST 1: Command Parser Logic
  console.log('\n--- TEST 1: WhatsApp Command Parser ("due") ---');
  try {
    const { handleWhatsAppCommand } = await import('../lib/whatsapp/commands.ts');
    const reply = await handleWhatsAppCommand('due', 'default_user');
    console.log('✅ Command output:\n' + reply);
  } catch (err) {
    console.error('❌ Test 1 Failed:', err);
  }

  // TEST 2: Incoming Payload Parser
  console.log('\n--- TEST 2: Meta Webhook Payload Parser ---');
  const mockPayload = {
    object: "whatsapp_business_account",
    entry: [{
      id: "1620167656774803",
      changes: [{
        value: {
          messaging_product: "whatsapp",
          metadata: {
            display_phone_number: "15551737718",
            phone_number_id: phoneId,
          },
          contacts: [{
            profile: { name: "Durgesh Rajendra Shewale" },
            wa_id: userPhone,
          }],
          messages: [{
            from: userPhone,
            id: "test_wamid_" + Date.now(),
            timestamp: String(Math.floor(Date.now() / 1000)),
            text: { body: "due" },
            type: "text",
          }],
        },
        field: "messages",
      }],
    }],
  };

  let parsed = [];
  try {
    const { parseIncomingTextMessages } = await import('../lib/whatsapp/incoming.ts');
    parsed = parseIncomingTextMessages(mockPayload);
    console.log('✅ Parsed messages count:', parsed.length);
    console.log('   Message text:', parsed[0]?.messageText);
    console.log('   Sender:', parsed[0]?.senderNumber);
    console.log('   Phone ID:', parsed[0]?.phoneNumberId);
  } catch (err) {
    console.error('❌ Test 2 Failed:', err);
  }

  // TEST 3: Local Next.js Webhook POST endpoint
  console.log('\n--- TEST 3: HTTP POST to http://localhost:3000/api/webhook ---');
  try {
    const res = await fetch('http://localhost:3000/api/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(mockPayload),
    });
    console.log('Status:', res.status, res.statusText);
    const body = await res.text();
    console.log('Response body:', body);
    if (res.status === 200) {
      console.log('✅ Local webhook endpoint passed!');
    } else {
      console.error('❌ Local webhook returned non-200');
    }
  } catch (err) {
    console.error('❌ Test 3 Failed (Is localhost:3000 running?):', err.message);
  }

  // TEST 4: Cloudflare Tunnel Public Webhook POST endpoint
  console.log('\n--- TEST 4: HTTP POST to Cloudflare Tunnel URL ---');
  const tunnelUrl = 'https://pioneer-atlantic-pam-session.trycloudflare.com/api/webhook';
  try {
    const res = await fetch(tunnelUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(mockPayload),
    });
    console.log('Tunnel Status:', res.status, res.statusText);
    const body = await res.text();
    console.log('Tunnel Response body:', body);
    if (res.status === 200) {
      console.log('✅ Cloudflare tunnel public webhook passed!');
    } else {
      console.error('❌ Cloudflare tunnel returned non-200');
    }
  } catch (err) {
    console.error('❌ Test 4 Failed:', err.message);
  }

  console.log('\n====================================================');
  console.log('🏁 TESTS COMPLETED');
  console.log('====================================================');
}

runUnitTests().catch(console.error);
