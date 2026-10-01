# Project Details: WhatsApp Automation

## 1. Description

WhatsApp Automation is a multi-tenant SaaS product built on the WhatsApp Business API (Meta WhatsApp Cloud API). It lets any type of business (classes, shops, salons, clinics, or anything else) automate customer conversations on WhatsApp without writing code.

One codebase serves many businesses. Each business gets its own WhatsApp number, settings, message content, and data, all kept separate.

This project replaces the earlier "life admin autopilot" project.

### Who it is for
- Coaching classes and institutes
- Retail shops
- Service businesses (salons, clinics, etc.)
- Any other business that talks to customers on WhatsApp

### Core modules (each business switches on what it needs)
- Auto-replies and FAQs (hours, prices, location)
- Bookings and appointments
- Orders and catalog
- Reminders and notifications (fees due, class timings, order updates)
- Broadcast messages (offers, announcements)
- Lead capture (collect name and enquiry, notify the owner)

## 2. Goal

- Build a sellable WhatsApp automation product that works for any type of business.
- Support at least 50 businesses at zero infrastructure cost.
- Make onboarding a new business fast, using ready-made business templates (e.g. Classes, Shop, Salon).
- Earn revenue from a monthly subscription charged to each business.

### Milestones
1. Two-way bot on Meta's free test number (receive a message, auto-reply)
2. Multi-tenant database and admin dashboard for businesses to edit their replies
3. First business template, piloted with one real customer
4. Self-serve onboarding (Meta Embedded Signup) and billing

## 3. Flow of the Project

### Message flow
1. A customer sends a WhatsApp message to a business's number.
2. Meta sends the message to our webhook.
3. The webhook verifies the request and identifies which business the number belongs to (`business_id`).
4. The business's enabled modules and settings are loaded.
5. The matching module decides the response (FAQ answer, booking step, order step, etc.).
6. The reply is sent back through the WhatsApp Cloud API.
7. The conversation is logged under that business.

### Business onboarding flow
1. The business signs up.
2. It connects its WhatsApp number to our app (manually at first, later through Embedded Signup).
3. It chooses a template (Classes, Shop, etc.).
4. It customizes replies and settings in the dashboard.
5. It goes live.

### Build flow
Phase 1 foundation, Phase 2 multi-tenant and dashboard, Phase 3 first template and pilot, Phase 4 self-serve onboarding and billing.

## 4. Strict Rules

### Budget rules (set by the owner)
1. **Cursor Pro is the only paid tool.** Nothing else is paid for.
2. **Everything else must be free.** Free tiers only, for hosting, database, tunnels, and any other service.
3. No investing in any other tool or service.

### Product rules
4. **Multi-tenant from day one.** Every record carries a `business_id`, and one business must never see another business's data.
5. **Configurable, not hardcoded.** Business-specific content lives in settings or the database, never in code.
6. **Must work for any type of business**, not only one niche.

### Technical rules
7. Use the Meta WhatsApp Cloud API directly (no paid Business Solution Provider).
8. Keep the code portable so it can move between free hosts.
9. Respect each host's terms: Vercel Hobby is non-commercial only, so it is for development and testing. Once selling, use a host that allows commercial use on its free tier, and check its current terms first.
10. Never commit secrets (API tokens, app secret, database keys). Keep them in environment variables.
11. Verify every incoming webhook request using Meta's signature.
12. Stay within free-tier limits and check them before promising capacity to customers.

