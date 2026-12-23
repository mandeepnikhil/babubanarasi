-- Babu Banarasi: anonymous visit counting
-- Run once in Supabase → SQL Editor (or `supabase db push`). Safe to run again.
--
-- To read the numbers: Table Editor → report_daily, report_funnel, report_sources,
-- report_pages, report_sarees, report_actions, report_searches.
--
-- No names, phone numbers, IP addresses or cookies. `visit` is a random number that
-- lives in one browser tab and is forgotten when the tab closes.

create table if not exists public.site_events (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  visit     uuid not null,
  name      text not null,      -- land, page, product, bag, checkout, order, lead, whatsapp, search, plan, near
  page      text not null,
  detail    text,
  source    text,               -- only on `land`
  campaign  text,               -- only on `land`
  device    text not null
);
create index if not exists site_events_at_idx on public.site_events (at);
create index if not exists site_events_visit_idx on public.site_events (visit);

-- Daily totals, kept after the detailed rows are deleted at 90 days
create table if not exists public.site_daily (
  day            date primary key,
  visits         integer not null default 0,
  page_views     integer not null default 0,
  saree_views    integer not null default 0,
  bag_adds       integer not null default 0,
  checkouts      integer not null default 0,
  orders         integer not null default 0,
  whatsapp_taps  integer not null default 0,
  forms          integer not null default 0
);

-- Abuse limit: a one-way hash of the connection and an hourly count. Not linked to visits; gone in a day.
create table if not exists public.site_limits (
  ip_hash  text not null,
  hour     timestamptz not null,
  hits     integer not null default 1,
  primary key (ip_hash, hour)
);

alter table public.site_events enable row level security;
alter table public.site_daily enable row level security;
alter table public.site_limits enable row level security;
revoke all on public.site_events, public.site_daily, public.site_limits from anon, authenticated;

-- Move whole days older than 90 days into site_daily
create or replace function public.site_rollup()
returns void
language sql
security definer
set search_path = ''
as $$
  with gone as (
    delete from public.site_events
     where at < (date_trunc('day', now() at time zone 'Asia/Kolkata') - interval '90 days') at time zone 'Asia/Kolkata'
    returning *
  )
  insert into public.site_daily as d (day, visits, page_views, saree_views, bag_adds, checkouts, orders, whatsapp_taps, forms)
  select (at at time zone 'Asia/Kolkata')::date, count(distinct visit),
         count(*) filter (where name = 'page'), count(*) filter (where name = 'product'),
         count(*) filter (where name = 'bag'), count(*) filter (where name = 'checkout'),
         count(*) filter (where name = 'order'), count(*) filter (where name = 'whatsapp'),
         count(*) filter (where name = 'lead')
  from gone group by 1
  on conflict (day) do update set
    visits = d.visits + excluded.visits, page_views = d.page_views + excluded.page_views,
    saree_views = d.saree_views + excluded.saree_views, bag_adds = d.bag_adds + excluded.bag_adds,
    checkouts = d.checkouts + excluded.checkouts, orders = d.orders + excluded.orders,
    whatsapp_taps = d.whatsapp_taps + excluded.whatsapp_taps, forms = d.forms + excluded.forms;
$$;
revoke all on function public.site_rollup() from public, anon, authenticated;

-- The only thing the website can do: add one event. It never says whether it was kept.
create or replace function public.site_event(
  p_visit uuid, p_name text, p_page text, p_detail text default null,
  p_source text default null, p_campaign text default null, p_device text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  heads   json := nullif(current_setting('request.headers', true), '')::json;
  ip      text := coalesce(heads ->> 'cf-connecting-ip', split_part(coalesce(heads ->> 'x-forwarded-for', 'unknown'), ',', 1));
  iphash  text := encode(sha256(convert_to('babubanarasi-visit:' || current_date || ':' || ip, 'UTF8')), 'hex');
  n       integer;
  today   bigint;
begin
  if p_visit is null or p_name is null or p_page is null
     or p_name not in ('land', 'page', 'product', 'bag', 'checkout', 'order', 'lead', 'whatsapp', 'search', 'plan', 'near')
     or p_page !~ '^/[a-z0-9-]{0,60}$'
     or coalesce(heads ->> 'user-agent', '') ~* 'bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|python' then
    return;
  end if;

  -- At most 600 events an hour from one connection
  insert into public.site_limits as l (ip_hash, hour) values (iphash, date_trunc('hour', now()))
  on conflict (ip_hash, hour) do update set hits = l.hits + 1
  returning hits into n;
  if n > 600 then return; end if;
  if n = 1 then delete from public.site_limits where hour < now() - interval '1 day'; end if;

  -- At most 20,000 a day in all, so the free database can't be filled up
  select count(*) into today from public.site_events
   where at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  if today >= 20000 then return; end if;
  if today = 0 then perform public.site_rollup(); end if;

  insert into public.site_events (visit, name, page, detail, source, campaign, device)
  values (p_visit, p_name, p_page, nullif(left(trim(p_detail), 80), ''),
          case when p_name = 'land' then coalesce(nullif(left(trim(p_source), 60), ''), 'direct') end,
          case when p_name = 'land' then nullif(left(trim(p_campaign), 60), '') end,
          case when p_device in ('phone', 'tablet', 'computer') then p_device else 'unknown' end);
end;
$$;
revoke all on function public.site_event(uuid, text, text, text, text, text, text) from public;
grant execute on function public.site_event(uuid, text, text, text, text, text, text) to anon, authenticated;

-- ---------- Reports (India time; the last 30 days unless it says otherwise) ----------

-- One row per day, newest first, for all time
create or replace view public.report_daily with (security_invoker = true) as
  select * from (
    select (at at time zone 'Asia/Kolkata')::date as day,
           count(distinct visit)::int as visits,
           (count(*) filter (where name = 'page'))::int as page_views,
           (count(*) filter (where name = 'product'))::int as saree_views,
           (count(*) filter (where name = 'bag'))::int as bag_adds,
           (count(*) filter (where name = 'checkout'))::int as checkouts,
           (count(*) filter (where name = 'order'))::int as orders,
           (count(*) filter (where name = 'whatsapp'))::int as whatsapp_taps,
           (count(*) filter (where name = 'lead'))::int as forms
    from public.site_events group by 1
    union all
    select day, visits, page_views, saree_views, bag_adds, checkouts, orders, whatsapp_taps, forms from public.site_daily
  ) t order by day desc;

-- How many visits reached each step
create or replace view public.report_funnel with (security_invoker = true) as
  with e as (select visit, name from public.site_events where at > now() - interval '30 days'),
  total as (select count(distinct visit) as n from e)
  select s.step, s.label, count(distinct e.visit)::int as visits,
         round(100.0 * count(distinct e.visit) / nullif((select n from total), 0), 1) as percent_of_visits
  from (values (1, 'Visited the site', null), (2, 'Viewed a saree', 'product'), (3, 'Added to bag', 'bag'),
               (4, 'Started checkout', 'checkout'), (5, 'Placed an order', 'order'),
               (6, 'Tapped WhatsApp', 'whatsapp'), (7, 'Sent a form', 'lead')) as s (step, label, name)
  left join e on s.name is null or e.name = s.name
  group by s.step, s.label order by s.step;

create or replace view public.report_sources with (security_invoker = true) as
  select source, coalesce(campaign, '') as campaign, device, count(distinct visit)::int as visits
  from public.site_events where name = 'land' and at > now() - interval '30 days'
  group by 1, 2, 3 order by visits desc;

create or replace view public.report_pages with (security_invoker = true) as
  select page, (count(*) filter (where name = 'page'))::int as views,
         (count(distinct visit) filter (where name = 'page'))::int as visits,
         (count(*) filter (where name = 'land'))::int as landed_here,
         (count(*) filter (where name = 'whatsapp'))::int as whatsapp_taps
  from public.site_events where at > now() - interval '30 days'
  group by 1 order by views desc;

create or replace view public.report_sarees with (security_invoker = true) as
  select detail as saree, (count(distinct visit) filter (where name = 'product'))::int as viewed,
         (count(distinct visit) filter (where name = 'bag'))::int as added_to_bag
  from public.site_events where name in ('product', 'bag') and at > now() - interval '30 days'
  group by 1 order by viewed desc;

-- Forms sent, orders by type, trip planner and "Where to next?" use
create or replace view public.report_actions with (security_invoker = true) as
  select case name when 'lead' then 'Form sent' when 'order' then 'Order placed'
                   when 'plan' then 'Used the trip planner' else 'Used Where to next' end as action,
         coalesce(detail, '') as detail, count(*)::int as times, count(distinct visit)::int as visits
  from public.site_events where name in ('lead', 'order', 'plan', 'near') and at > now() - interval '30 days'
  group by 1, 2 order by times desc;

create or replace view public.report_searches with (security_invoker = true) as
  select detail as searched_for, count(*)::int as times
  from public.site_events where name = 'search' and detail is not null and at > now() - interval '30 days'
  group by 1 order by times desc;

-- Reports are for you, in the dashboard. The website can't read them.
revoke all on public.report_daily, public.report_funnel, public.report_sources, public.report_pages,
  public.report_sarees, public.report_actions, public.report_searches from anon, authenticated;
