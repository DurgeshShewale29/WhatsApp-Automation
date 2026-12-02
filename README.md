# WhatsApp Automation

Multi-tenant WhatsApp bot platform built on the **Meta WhatsApp Cloud API**. Long-term goal: a sellable SaaS that any business (classes, shops, salons, clinics, and more) can use to automate customer chats without writing code.

Full product rules and milestones live in [`project_details.md`](./project_details.md).

## What is built today

The foundation for that SaaS is in place, and the first working use case on top of it is **Life Admin Autopilot**: a personal bill / subscription / document tracker controlled by WhatsApp commands and a web dashboard.

| Area | Status |
| --- | --- |
| Meta webhook (verify + signature check) | Done |
| Send text replies via Cloud API | Done |
| Multi-tenant tables (`businesses`, `customers`, `messages`) | Done |
| Module system (`faq`, `life-admin` / reminders) | Done |
| Life Admin web dashboard | Done |
| WhatsApp simulator (no Meta needed) | Done |
| Business admin dashboard, templates, billing, Embedded Signup | Not built yet |

### Message flow (current)

1. Customer sends a WhatsApp message to the connected number.
2. Meta posts it to `/api/webhook`.
3. The webhook verifies Meta’s signature, finds the business by `phone_number_id`, and saves the customer + inbound message under that `business_id`.
4. Modules decide the reply (Life Admin commands first, then FAQ / `settings.autoReply`).
5. The reply is sent through the Cloud API and saved as an outbound message.

### Life Admin WhatsApp commands

```
help
add Netflix 649 on 15 Nov monthly
add Electricity 1200 on 25 Nov
add Passport on 2030-05-10 yearly
due   (or list)
done Netflix
```

Web UI: `/` dashboard, `/simulator` chat tester, `/privacy` policy page.

## Stack

- **Next.js 16** (App Router) + TypeScript + React 19
- **Supabase** (Postgres, free tier) via service-role key
- **Meta WhatsApp Cloud API** directly (no paid BSP)
- Portable Node host (`output: "standalone"`). Free tiers only.

## Project structure

```
app/
  api/webhook/          Meta webhook (GET verify, POST messages)
  api/items/            Life Admin item CRUD
  api/simulator/        Simulator chat endpoint
  api/cron/daily/       Reminder cron job
  api/calendar/export/  .ics calendar export
  page.tsx              Life Admin dashboard
  simulator/            WhatsApp command simulator UI
  privacy/              Privacy policy
lib/
  whatsapp/             Verify, parse, send, command parsing
  db/                   Supabase client + business/customer/message helpers
  modules/              Pluggable reply modules (faq, life-admin)
  items/                Life Admin item service
  calendar/             ICS export
supabase/migrations/    SQL schema
scripts/                Local Meta helper scripts
tests/                  Webhook flow test
```

## Requirements

- Node.js **20.9+**
- Free Supabase project
- Meta developer app with WhatsApp (for real messages)
- ngrok free tier (to expose localhost to Meta)

## Setup

### 1. Install and run

```bash
npm install
copy .env.example .env.local
```

On macOS / Linux: `cp .env.example .env.local`

Fill `.env.local` (never commit it):

| Variable | Purpose |
| --- | --- |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta phone number ID |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | WhatsApp Business Account ID |
| `WHATSAPP_ACCESS_TOKEN` | Cloud API access token |
| `WHATSAPP_APP_SECRET` | App secret (webhook signature) |
| `WHATSAPP_VERIFY_TOKEN` | Any long string you invent |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret / service_role key |
| `CRON_SECRET` | Optional; protects `/api/cron/daily` |

```bash
npm run dev
```

App: [http://localhost:3000](http://localhost:3000)

### 2. Database

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run both migrations in order:
   - `supabase/migrations/20261002011700_multi_tenant.sql`
   - `supabase/migrations/20261119_life_admin.sql`
3. Copy project URL → `SUPABASE_URL`, secret/service_role key → `SUPABASE_SERVICE_ROLE_KEY`.

Insert a business so the webhook can resolve the number:

```sql
insert into public.businesses (name, whatsapp_phone_number_id, settings)
values (
  'Test business',
  'PASTE_PHONE_NUMBER_ID',
  '{"autoReply":"Thanks — we got your message."}'::jsonb
);
```

### 3. Expose localhost (ngrok)

```bash
ngrok http 3000
```

Copy the `https://` URL. Free ngrok URLs change each restart — update Meta if it changes.

### 4. Meta webhook

1. [developers.facebook.com/apps](https://developers.facebook.com/apps) → add **WhatsApp**.
2. Copy token, phone number ID, WABA ID, and app secret into `.env.local`. Restart `npm run dev`.
3. **WhatsApp → Configuration**:
   - Callback URL: `https://YOUR-NGROK-HOST/api/webhook`
   - Verify token: same as `WHATSAPP_VERIFY_TOKEN`
4. Subscribe to the **messages** field.

### 5. Test

**Without Meta:** open `/simulator` and try `help`, `add …`, `due`, `done …`.

**With Meta:** add your phone under **API Setup**, message the test number, confirm the reply, then check `customers` and `messages` in Supabase.

## Scripts

| Script | Use |
| --- | --- |
| `scripts/setup-webhook.mjs` | Configure Meta webhook via API |
| `scripts/update-webhook-url.mjs` | Update callback URL |
| `scripts/send-template.mjs` | Send a template message |
| `scripts/check-msg-status.mjs` | Check message status |
| `scripts/e2e-test.mjs` | End-to-end smoke test |
| `tests/webhook-flow.test.mjs` | Webhook flow test |

## Rules (summary)

- Cursor Pro is the only paid tool; everything else uses free tiers.
- Multi-tenant: tenant data is scoped by `business_id`.
- Business content lives in DB / settings, not hardcoded in code.
- Never commit secrets.
- Verify every Meta webhook with the app secret signature.
- Vercel Hobby is for non-commercial development only; for selling, use a free host that allows commercial use.

## Roadmap (from project_details.md)

1. Two-way bot on Meta’s free test number — **in progress / largely done**
2. Multi-tenant DB + admin dashboard for businesses to edit replies
3. First business template + one real pilot customer
4. Self-serve onboarding (Embedded Signup) + billing
