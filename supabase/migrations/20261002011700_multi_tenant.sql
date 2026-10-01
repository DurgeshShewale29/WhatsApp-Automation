-- One row per business. Tenant data lives on customers and messages via business_id.
-- whatsapp_phone_number_id is how a webhook finds the business. Null until a number is connected.
-- template_type and settings stay data, so any business type can be stored without a code change.

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  whatsapp_phone_number_id text,
  template_type text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create unique index businesses_whatsapp_phone_number_id_idx
  on public.businesses (whatsapp_phone_number_id);

-- (id, business_id) is unique so a message cannot point at another business's customer.
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  whatsapp_number text not null,
  name text,
  created_at timestamptz not null default now(),
  constraint customers_business_number_key unique (business_id, whatsapp_number),
  constraint customers_id_business_id_key unique (id, business_id)
);

create index customers_business_id_idx
  on public.customers (business_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  customer_id uuid not null,
  direction text not null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint messages_customer_same_business_fkey
    foreign key (customer_id, business_id)
    references public.customers (id, business_id)
    on delete cascade,
  constraint messages_direction_check
    check (direction in ('inbound', 'outbound'))
);

create index messages_business_id_idx
  on public.messages (business_id);

-- Deny the public anon key. The service role bypasses this and must still filter by business_id.
alter table public.businesses enable row level security;
alter table public.customers enable row level security;
alter table public.messages enable row level security;
