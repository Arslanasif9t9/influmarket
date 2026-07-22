-- InfluMarket — payment methods (admin-managed) + uploads bucket
-- Prefixed/scoped: no impact on existing objects. Idempotent.

create table if not exists public.im_payment_methods (
  id text primary key,
  method_type text not null check (method_type in ('easypaisa', 'jazzcash', 'bank')),
  account_title text not null,
  account_number text not null,
  bank_name text,
  iban text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.im_payment_methods enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'im_payment_methods' and policyname = 'im_open_mvp'
  ) then
    create policy "im_open_mvp" on public.im_payment_methods
      for all to anon, authenticated using (true) with check (true);
  end if;
end $$;

-- Seed: owner's first account (only if not already present)
insert into public.im_payment_methods
  (id, method_type, account_title, account_number, active, sort_order)
select 'pm-easypaisa-arslan', 'easypaisa', 'Arslan Ahmad', '03450776252', true, 0
where not exists (
  select 1 from public.im_payment_methods where account_number = '03450776252'
);

-- ---------- Storage: public uploads bucket (CNIC, receipts) ----------
-- Public-read with unguessable uuid paths (MVP tradeoff — see PLANNING.md §15D).
insert into storage.buckets (id, name, public)
values ('im-uploads', 'im-uploads', true)
on conflict (id) do nothing;

-- Allow the app (anon role) to upload into ONLY this bucket.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'im_uploads_insert'
  ) then
    create policy "im_uploads_insert" on storage.objects
      for insert to anon, authenticated
      with check (bucket_id = 'im-uploads');
  end if;
end $$;
