-- InfluMarket — Milestone 1 schema (profiles + roles)
-- Run this in Supabase Dashboard → SQL Editor after creating the project.
-- Later milestones will extend this file (services, orders, wallets, chat...).

-- ---------- Enums ----------
create type public.user_role as enum ('client', 'influencer');

-- ---------- Profiles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  full_name text not null,
  email text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- ---------- Auto-create profile on signup ----------
-- Reads full_name/role from the signUp() metadata sent by the app.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'client'),
    coalesce(new.raw_user_meta_data ->> 'full_name', 'User'),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;

-- Anyone logged in can view profiles (needed for the marketplace).
create policy "profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

-- Users can update only their own profile; role changes are not allowed here.
create policy "users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()));

-- ============================================================
-- Milestone 2 — influencer/client details, services, verification
-- ============================================================

create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected');

create type public.service_type as enum (
  'tiktok_video', 'tiktok_mention', 'ig_reel', 'ig_story', 'ig_post',
  'yt_video', 'ugc_video', 'custom'
);

-- ---------- Influencer extended profile ----------
create table public.influencer_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  bio text not null default '',
  niches text[] not null default '{}',
  -- [{ platform, handle, followers }]
  platforms jsonb not null default '[]',
  verification_status public.verification_status not null default 'unverified',
  verification_code text not null,
  cnic_front_url text,
  cnic_back_url text,
  created_at timestamptz not null default now()
);

alter table public.influencer_profiles enable row level security;

create policy "influencer profiles viewable by authenticated"
  on public.influencer_profiles for select to authenticated using (true);

create policy "influencers manage own details"
  on public.influencer_profiles for insert to authenticated
  with check (auth.uid() = user_id);

-- Verification status can only move to 'pending' from the app;
-- 'verified'/'rejected' are set by admins via the service role.
create policy "influencers update own details"
  on public.influencer_profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and verification_status in ('unverified', 'pending'));

-- ---------- Client extended profile ----------
create table public.client_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  business_name text not null default '',
  description text not null default '',
  website text not null default '',
  created_at timestamptz not null default now()
);

alter table public.client_profiles enable row level security;

create policy "client profiles viewable by authenticated"
  on public.client_profiles for select to authenticated using (true);

create policy "clients manage own details"
  on public.client_profiles for insert to authenticated
  with check (auth.uid() = user_id);

create policy "clients update own details"
  on public.client_profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- Services ----------
create table public.services (
  id text primary key,
  influencer_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  type public.service_type not null default 'custom',
  description text not null default '',
  price numeric(12, 2) not null check (price >= 500),
  delivery_days int not null default 3 check (delivery_days between 1 and 60),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index services_influencer_idx on public.services (influencer_id);

alter table public.services enable row level security;

create policy "services viewable by authenticated"
  on public.services for select to authenticated using (true);

create policy "influencers insert own services"
  on public.services for insert to authenticated
  with check (auth.uid() = influencer_id);

create policy "influencers update own services"
  on public.services for update to authenticated
  using (auth.uid() = influencer_id)
  with check (auth.uid() = influencer_id);

create policy "influencers delete own services"
  on public.services for delete to authenticated
  using (auth.uid() = influencer_id);

-- ---------- Storage note ----------
-- Create a PRIVATE storage bucket named "verification-docs" in the dashboard
-- for CNIC images. Only admins (service role) should read it.
-- The app will upload CNIC files there once real auth is connected (M6 admin panel
-- reads them from the same bucket).

-- ============================================================
-- Milestone 4 — orders, escrow, wallet
-- ============================================================

create type public.order_status as enum (
  'awaiting_payment', 'awaiting_acceptance', 'active', 'delivered', 'revision',
  'completed', 'declined', 'disputed', 'cancelled'
);

create table public.orders (
  id text primary key,
  client_id uuid not null references public.profiles (id),
  client_name text not null,
  influencer_id uuid not null references public.profiles (id),
  influencer_name text not null,
  service_id text not null,
  service_title text not null,
  service_type public.service_type not null,
  price numeric(12,2) not null,
  client_fee numeric(12,2) not null,
  commission numeric(12,2) not null,
  influencer_earning numeric(12,2) not null,
  status public.order_status not null default 'awaiting_payment',
  -- Manual-payment MVP: client's transfer receipt (admin confirms → escrow).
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

create index orders_client_idx on public.orders (client_id);
create index orders_influencer_idx on public.orders (influencer_id);

alter table public.orders enable row level security;

-- Only the two parties can see an order.
create policy "parties can view their orders"
  on public.orders for select to authenticated
  using (auth.uid() = client_id or auth.uid() = influencer_id);

-- Clients create orders for themselves.
create policy "clients create own orders"
  on public.orders for insert to authenticated
  with check (auth.uid() = client_id);

-- Both parties can update (transitions are validated app-side for MVP;
-- tighten with a status-transition trigger before public launch).
create policy "parties update their orders"
  on public.orders for update to authenticated
  using (auth.uid() = client_id or auth.uid() = influencer_id)
  with check (auth.uid() = client_id or auth.uid() = influencer_id);

-- ---------- Withdrawals ----------
create table public.withdrawals (
  id text primary key,
  user_id uuid not null references public.profiles (id),
  amount numeric(12,2) not null check (amount >= 1000),
  method text not null check (method in ('jazzcash', 'easypaisa', 'bank')),
  account_details text not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  created_at timestamptz not null default now()
);

create index withdrawals_user_idx on public.withdrawals (user_id);

alter table public.withdrawals enable row level security;

create policy "users view own withdrawals"
  on public.withdrawals for select to authenticated
  using (auth.uid() = user_id);

create policy "users create own withdrawals"
  on public.withdrawals for insert to authenticated
  with check (auth.uid() = user_id);
-- Status changes (paid/rejected) are done by admins via the service role.

-- ============================================================
-- Milestone 5 — chat with contact-info protection
-- ============================================================

create table public.conversations (
  id text primary key,
  client_id uuid not null references public.profiles (id),
  client_name text not null,
  influencer_id uuid not null references public.profiles (id),
  influencer_name text not null,
  last_message text not null default '',
  last_at timestamptz not null default now()
);

create index conversations_client_idx on public.conversations (client_id);
create index conversations_influencer_idx on public.conversations (influencer_id);

alter table public.conversations enable row level security;

create policy "parties view their conversations"
  on public.conversations for select to authenticated
  using (auth.uid() = client_id or auth.uid() = influencer_id);

create policy "clients start conversations"
  on public.conversations for insert to authenticated
  with check (auth.uid() = client_id);

create policy "parties update their conversations"
  on public.conversations for update to authenticated
  using (auth.uid() = client_id or auth.uid() = influencer_id)
  with check (auth.uid() = client_id or auth.uid() = influencer_id);

-- ---------- Messages ----------
-- Note: the app masks contact info BEFORE insert (chat-filter.ts).
-- For production, repeat the filtering in an edge function / trigger so
-- it cannot be bypassed by a modified client. Flagged messages are kept
-- for the admin moderation queue (M6).
create table public.messages (
  id text primary key,
  conversation_id text not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id),
  body text not null,
  flagged boolean not null default false,
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

create policy "parties view conversation messages"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.client_id = auth.uid() or c.influencer_id = auth.uid())
    )
  );

create policy "parties send messages"
  on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.client_id = auth.uid() or c.influencer_id = auth.uid())
    )
  );

-- ============================================================
-- Milestone 7 — reviews
-- ============================================================

create table public.reviews (
  id text primary key,
  order_id text not null references public.orders (id),
  from_id uuid not null references public.profiles (id),
  from_name text not null,
  to_id uuid not null references public.profiles (id),
  stars int not null check (stars between 1 and 5),
  text text not null default '',
  created_at timestamptz not null default now(),
  -- One review per order per reviewer.
  unique (order_id, from_id)
);

create index reviews_to_idx on public.reviews (to_id);

alter table public.reviews enable row level security;

create policy "reviews viewable by authenticated"
  on public.reviews for select to authenticated using (true);

-- Reviewer must be a party of a COMPLETED order.
create policy "parties review completed orders"
  on public.reviews for insert to authenticated
  with check (
    from_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.status = 'completed'
        and (o.client_id = auth.uid() or o.influencer_id = auth.uid())
    )
  );
