-- Life Admin Autopilot Schema
-- Tracks bills, subscriptions, warranties, and document expirations with reminders.

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'default_user',
  business_id uuid references public.businesses(id) on delete cascade,
  type text not null check (type in ('bill', 'subscription', 'document')),
  name text not null,
  amount numeric(12, 2),
  due_date date not null,
  repeat text not null default 'none' check (repeat in ('none', 'monthly', 'yearly')),
  status text not null default 'active' check (status in ('active', 'done')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists items_user_id_idx on public.items (user_id);
create index if not exists items_due_date_idx on public.items (due_date);
create index if not exists items_status_idx on public.items (status);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  remind_on date not null,
  status text not null default 'pending' check (status in ('pending', 'shown', 'sent', 'due')),
  created_at timestamptz not null default now()
);

create index if not exists reminders_item_id_idx on public.reminders (item_id);
create index if not exists reminders_remind_on_idx on public.reminders (remind_on);
create index if not exists reminders_status_idx on public.reminders (status);

-- Enable RLS
alter table public.items enable row level security;
alter table public.reminders enable row level security;

-- In server-only service role client, queries bypass RLS.
-- Add policies for authenticated / anon users if needed later.
