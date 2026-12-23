-- Babu Banarasi: events and "I'm coming" replies
-- Run once in Supabase → SQL Editor (or `supabase db push`). Needs 0002 first.
--
-- To add an event: Table Editor → events → Insert row. Tick `published` to show it.
-- To see who's coming: Table Editor → event_rsvps.

create table if not exists public.events (
  id          bigint generated always as identity primary key,
  title       text not null check (char_length(title) between 3 and 120),
  summary     text check (char_length(summary) <= 600),
  starts_at   timestamptz not null,
  ends_at     timestamptz check (ends_at is null or ends_at > starts_at),
  place       text not null,
  price       integer check (price >= 0),        -- rupees per person; 0 = free, empty = "Ask us"
  seats       integer check (seats > 0),         -- empty = no limit
  image       text,                              -- e.g. images/sitar.jpg, or a full https:// link
  published   boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.event_rsvps (
  id          bigint generated always as identity primary key,
  event_id    bigint not null references public.events (id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 80),
  phone       text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  guests      integer not null default 1 check (guests between 1 and 10),
  created_at  timestamptz not null default now(),
  unique (event_id, phone)
);

alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;

-- Anyone may read published events. Only you (dashboard) can add or change them.
revoke all on public.events from anon, authenticated;
grant select on public.events to anon, authenticated;
drop policy if exists "events: read published" on public.events;
create policy "events: read published" on public.events
  for select to anon, authenticated using (published);

-- Names and phone numbers: no browser access at all.
revoke all on public.event_rsvps from anon, authenticated;

-- How many are coming to each published event (numbers only, never who)
create or replace function public.event_headcounts()
returns table (event_id bigint, going bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select r.event_id, sum(r.guests)::bigint
  from public.event_rsvps r
  join public.events e on e.id = r.event_id
  where e.published and coalesce(e.ends_at, e.starts_at + interval '3 hours') > now()
  group by r.event_id;
$$;

-- Say "I'm coming". Returns: ok, full, closed, invalid or busy.
-- A repeat reply from the same phone keeps the first one, and looks the same
-- from outside, so nobody can use this to check who else is on the list.
create or replace function public.event_rsvp(p_event bigint, p_name text, p_phone text, p_guests integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  ev      public.events%rowtype;
  going   bigint;
  replies bigint;
  tel     text := regexp_replace(coalesce(p_phone, ''), '[\s\-().]', '', 'g');
  who     text := trim(coalesce(p_name, ''));
  heads   json := nullif(current_setting('request.headers', true), '')::json;
  ip      text := coalesce(heads ->> 'cf-connecting-ip', split_part(coalesce(heads ->> 'x-forwarded-for', 'unknown'), ',', 1));
  iphash  text := encode(sha256(convert_to('babubanarasi-rsvp:' || ip, 'UTF8')), 'hex');
begin
  if char_length(who) not between 2 and 80 or tel !~ '^\+?[0-9]{8,15}$' or p_guests is null or p_guests not between 1 and 10 then
    return 'invalid';
  end if;

  -- At most 20 replies an hour from one connection
  select count(*) into replies from public.request_log
   where fn = 'event-rsvp' and ip_hash = iphash and at > now() - interval '1 hour';
  if replies >= 20 then return 'busy'; end if;
  insert into public.request_log (ip_hash, fn) values (iphash, 'event-rsvp');

  -- Lock the event so two people can't take the last seat together
  select * into ev from public.events where id = p_event and published for update;
  if not found or ev.starts_at <= now() then return 'closed'; end if;

  if exists (select 1 from public.event_rsvps where event_id = ev.id and phone = tel) then return 'ok'; end if;

  select coalesce(sum(guests), 0) into going from public.event_rsvps where event_id = ev.id;
  if going + p_guests > coalesce(ev.seats, 1000) then return 'full'; end if;

  insert into public.event_rsvps (event_id, name, phone, guests) values (ev.id, who, tel, p_guests);
  return 'ok';
end;
$$;

revoke all on function public.event_headcounts() from public;
revoke all on function public.event_rsvp(bigint, text, text, integer) from public;
grant execute on function public.event_headcounts() to anon, authenticated;
grant execute on function public.event_rsvp(bigint, text, text, integer) to anon, authenticated;
