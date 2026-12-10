-- CCA disposable camera. Paste all of this into Supabase > SQL Editor and press Run. Safe to run twice.

create table if not exists public.camera_events (
  code            text primary key,
  name            text not null,
  event_date      date not null,
  shots_per_guest int  not null default 24,          -- 0 means unlimited
  reveal_mode     text not null default 'live' check (reveal_mode in ('live', 'timed')),
  reveal_at       timestamptz,
  is_open         boolean not null default true,
  sell_film       boolean not null default true,     -- may guests buy more photos?
  created_at      timestamptz not null default now()
);

-- Columns added later, for anyone who ran an earlier copy of this file
alter table public.camera_events add column if not exists sell_film boolean not null default true;
-- The code in invite links: holders can look at the album but not take photos
alter table public.camera_events add column if not exists view_code text not null unique
  default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);

create table if not exists public.camera_photos (
  id         uuid primary key,
  event_code text not null references public.camera_events (code) on delete cascade,
  guest_id   uuid not null,
  guest_name text not null default '',
  status     text not null default 'pending' check (status in ('pending', 'ready')),
  created_at timestamptz not null default now()
);
create index if not exists camera_photos_event on public.camera_photos (event_code, created_at);

-- Film bought by guests. Kept even if the event is deleted, because these are payment records.
create table if not exists public.camera_orders (
  reference  text primary key,
  event_code text not null,
  event_name text not null,
  guest_id   uuid not null,
  photos     int  not null check (photos > 0),
  amount_kes int  not null check (amount_kes > 0),
  status     text not null default 'pending' check (status in ('pending', 'paid')),
  created_at timestamptz not null default now(),
  paid_at    timestamptz
);
create index if not exists camera_orders_guest on public.camera_orders (event_code, guest_id);

-- Locked to the public: only the website's server key can read or write.
alter table public.camera_events enable row level security;
alter table public.camera_photos enable row level security;
alter table public.camera_orders enable row level security;
revoke all on public.camera_events, public.camera_photos, public.camera_orders from anon, authenticated;
grant all on public.camera_events, public.camera_photos, public.camera_orders to service_role;

-- Claims one shot for a guest. The lock stops two uploads at once from beating the limit.
create or replace function public.camera_reserve(p_id uuid, p_code text, p_guest uuid, p_name text, p_max int)
returns text language plpgsql set search_path = '' as $$
declare
  ev  public.camera_events;
  old public.camera_photos;
  bought int;
begin
  perform pg_advisory_xact_lock(hashtext(p_code));
  select * into ev from public.camera_events where code = p_code;
  if not found then return 'missing'; end if;

  select * into old from public.camera_photos where id = p_id;
  if found then
    if old.guest_id <> p_guest or old.event_code <> p_code then return 'conflict'; end if;
    return case when old.status = 'ready' then 'done' else 'ok' end;
  end if;

  if not ev.is_open then return 'closed'; end if;
  -- unfinished uploads stop counting after 10 minutes
  if (select count(*) from public.camera_photos where event_code = p_code
        and (status = 'ready' or created_at > now() - interval '10 minutes')) >= p_max then return 'full'; end if;
  select coalesce(sum(photos), 0) into bought from public.camera_orders
    where event_code = p_code and guest_id = p_guest and status = 'paid';
  if ev.shots_per_guest > 0 and
     (select count(*) from public.camera_photos where event_code = p_code and guest_id = p_guest
        and (status = 'ready' or created_at > now() - interval '10 minutes')) >= ev.shots_per_guest + bought then return 'limit'; end if;

  insert into public.camera_photos (id, event_code, guest_id, guest_name) values (p_id, p_code, p_guest, p_name);
  return 'ok';
end $$;
revoke all on function public.camera_reserve(uuid, text, uuid, text, int) from public, anon, authenticated;
grant execute on function public.camera_reserve(uuid, text, uuid, text, int) to service_role;

-- Private photo storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', false, 4194304, array['image/jpeg'])
on conflict (id) do nothing;

notify pgrst, 'reload schema';
