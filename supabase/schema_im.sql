-- ============================================================
-- InfluMarket — PREFIXED schema (im_) for an EXISTING Supabase project
-- ============================================================
-- • Every object is prefixed im_  → zero impact on existing tables.
-- • NO Supabase Auth: custom authentication via im_users
--   (password hashed app-side with per-user salt).
-- • No enums (text + CHECK constraints) → no type-name collisions.
-- • All ids are text (generated app-side).
-- • Idempotent: safe to re-run (IF NOT EXISTS everywhere).
--
-- SECURITY NOTE (MVP): with custom auth the app connects as the anon
-- role, so RLS policies are permissive. Before public launch move
-- reads/writes behind Edge Functions that verify the app session.

-- ---------- Users (custom auth) ----------
create table if not exists public.im_users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  salt text not null,
  role text not null check (role in ('client', 'influencer')),
  full_name text not null,
  phone text,
  avatar_url text,
  status text not null default 'active' check (status in ('active', 'banned')),
  created_at timestamptz not null default now()
);

-- ---------- Influencer extended profile ----------
create table if not exists public.im_influencer_profiles (
  user_id text primary key references public.im_users (id) on delete cascade,
  bio text not null default '',
  niches text[] not null default '{}',
  platforms jsonb not null default '[]',
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected')),
  verification_code text not null,
  cnic_front_url text,
  cnic_back_url text,
  created_at timestamptz not null default now()
);

-- ---------- Client extended profile ----------
create table if not exists public.im_client_profiles (
  user_id text primary key references public.im_users (id) on delete cascade,
  business_name text not null default '',
  description text not null default '',
  website text not null default '',
  created_at timestamptz not null default now()
);

-- ---------- Services ----------
create table if not exists public.im_services (
  id text primary key,
  influencer_id text not null references public.im_users (id) on delete cascade,
  title text not null,
  type text not null default 'custom' check (type in (
    'tiktok_video', 'tiktok_mention', 'ig_reel', 'ig_story', 'ig_post',
    'yt_video', 'ugc_video', 'custom'
  )),
  description text not null default '',
  price numeric(12,2) not null check (price >= 500),
  delivery_days int not null default 3 check (delivery_days between 1 and 60),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists im_services_influencer_idx
  on public.im_services (influencer_id);

-- ---------- Orders (escrow lifecycle) ----------
create table if not exists public.im_orders (
  id text primary key,
  client_id text not null references public.im_users (id),
  client_name text not null,
  influencer_id text not null references public.im_users (id),
  influencer_name text not null,
  service_id text not null,
  service_title text not null,
  service_type text not null,
  price numeric(12,2) not null,
  client_fee numeric(12,2) not null,
  commission numeric(12,2) not null,
  influencer_earning numeric(12,2) not null,
  status text not null default 'awaiting_payment' check (status in (
    'awaiting_payment', 'awaiting_acceptance', 'active', 'delivered',
    'revision', 'completed', 'declined', 'disputed', 'cancelled'
  )),
  receipt_url text,
  requirements text not null default '',
  delivery_link text,
  delivery_note text,
  delivery_days int not null default 3,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  delivered_at timestamptz,
  completed_at timestamptz
);

create index if not exists im_orders_client_idx on public.im_orders (client_id);
create index if not exists im_orders_influencer_idx on public.im_orders (influencer_id);

-- ---------- Withdrawals ----------
create table if not exists public.im_withdrawals (
  id text primary key,
  user_id text not null references public.im_users (id),
  amount numeric(12,2) not null check (amount >= 1000),
  method text not null check (method in ('jazzcash', 'easypaisa', 'bank')),
  account_details text not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists im_withdrawals_user_idx on public.im_withdrawals (user_id);

-- ---------- Chat ----------
create table if not exists public.im_conversations (
  id text primary key,
  client_id text not null references public.im_users (id),
  client_name text not null,
  influencer_id text not null references public.im_users (id),
  influencer_name text not null,
  last_message text not null default '',
  last_at timestamptz not null default now()
);

create index if not exists im_conversations_client_idx on public.im_conversations (client_id);
create index if not exists im_conversations_influencer_idx on public.im_conversations (influencer_id);

create table if not exists public.im_messages (
  id text primary key,
  conversation_id text not null references public.im_conversations (id) on delete cascade,
  sender_id text not null references public.im_users (id),
  body text not null,
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists im_messages_conversation_idx
  on public.im_messages (conversation_id, created_at);

-- ---------- Reviews ----------
create table if not exists public.im_reviews (
  id text primary key,
  order_id text not null references public.im_orders (id),
  from_id text not null references public.im_users (id),
  from_name text not null,
  to_id text not null references public.im_users (id),
  stars int not null check (stars between 1 and 5),
  text text not null default '',
  created_at timestamptz not null default now(),
  unique (order_id, from_id)
);

create index if not exists im_reviews_to_idx on public.im_reviews (to_id);

-- ---------- RLS (permissive for MVP — see security note above) ----------
do $$
declare
  t text;
begin
  foreach t in array array[
    'im_users', 'im_influencer_profiles', 'im_client_profiles', 'im_services',
    'im_orders', 'im_withdrawals', 'im_conversations', 'im_messages', 'im_reviews'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = t and policyname = 'im_open_mvp'
    ) then
      execute format(
        'create policy "im_open_mvp" on public.%I for all to anon, authenticated using (true) with check (true)',
        t
      );
    end if;
  end loop;
end $$;
