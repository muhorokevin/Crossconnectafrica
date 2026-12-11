-- CCA shop orders and abuse protection. Paste all of this into Supabase > SQL Editor and press Run. Safe to run twice.

create table if not exists public.shop_orders (
  reference  text primary key,
  items      jsonb not null,
  amount_kes int  not null check (amount_kes > 0),
  name       text not null,
  phone      text not null,
  email      text not null default '',
  delivery   text not null check (delivery in ('pickup', 'nairobi', 'kenya')),
  address    text not null default '',
  note       text not null default '',
  is_test    boolean not null default false,
  status     text not null default 'pending' check (status in ('pending', 'paid', 'done')),
  created_at timestamptz not null default now(),
  paid_at    timestamptz
);
create index if not exists shop_orders_newest on public.shop_orders (created_at desc);

-- Added later: pay-later orders, cancelling, and eTIMS invoices
alter table public.shop_orders
  add column if not exists pay       text not null default 'online' check (pay in ('online', 'later')),
  add column if not exists company   text not null default '',
  add column if not exists kra_pin   text not null default '',
  add column if not exists etims_no  text not null default '',
  add column if not exists etims_pdf boolean not null default false;
alter table public.shop_orders drop constraint if exists shop_orders_status_check;
alter table public.shop_orders add constraint shop_orders_status_check check (status in ('pending', 'paid', 'done', 'cancelled'));

create table if not exists public.shop_invoices (
  reference text primary key references public.shop_orders (reference) on delete cascade,
  pdf       text not null  -- base64
);
alter table public.shop_invoices enable row level security;
revoke all on public.shop_invoices from anon, authenticated;
grant all on public.shop_invoices to service_role;

create table if not exists public.rate_limits (
  key       text primary key,
  hits      int not null,
  resets_at timestamptz not null
);

-- Only the website's server may touch these; nobody else, even with the public key
alter table public.shop_orders enable row level security;
alter table public.rate_limits enable row level security;
revoke all on public.shop_orders, public.rate_limits from anon, authenticated;
grant all on public.shop_orders, public.rate_limits to service_role;

create or replace function public.rate_hit(p_key text, p_seconds int)
returns int language plpgsql set search_path = '' as $$
declare
  n int;
begin
  if random() < 0.01 then delete from public.rate_limits where resets_at < now(); end if;
  insert into public.rate_limits as r (key, hits, resets_at)
    values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    hits = case when r.resets_at < now() then 1 else r.hits + 1 end,
    resets_at = case when r.resets_at < now() then now() + make_interval(secs => p_seconds) else r.resets_at end
  returning r.hits into n;
  return n;
end $$;
revoke all on function public.rate_hit(text, int) from public, anon, authenticated;
grant execute on function public.rate_hit(text, int) to service_role;

-- Anything added to this database later starts locked too
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

notify pgrst, 'reload schema';
