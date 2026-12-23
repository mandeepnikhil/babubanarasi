-- Babu Banarasi: choose any dates on the private dashboard
-- Needs 0005_dashboard.sql. Run once in Supabase → SQL Editor. Safe to run again.
-- Access is unchanged: only people in site_owners get an answer.

-- Totals between two days. Internal: only site_dashboard() uses it.
create or replace function public.site_totals(p_from date, p_to date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('visits', coalesce(sum(visits), 0), 'page_views', coalesce(sum(page_views), 0),
           'saree_views', coalesce(sum(saree_views), 0), 'bag_adds', coalesce(sum(bag_adds), 0), 'orders', coalesce(sum(orders), 0),
           'whatsapp_taps', coalesce(sum(whatsapp_taps), 0), 'forms', coalesce(sum(forms), 0))
  from public.report_daily where day between p_from and p_to;
$$;
revoke all on function public.site_totals(date, date) from public, anon, authenticated;

drop function if exists public.site_dashboard();
create or replace function public.site_dashboard(p_from date default null, p_to date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today  date := (now() at time zone 'Asia/Kolkata')::date;
  d_to   date := least(coalesce(p_to, today), today);
  d_from date := least(coalesce(p_from, d_to - 29), d_to);
  t0     timestamptz;
  t1     timestamptz;
begin
  if auth.uid() is null or not exists (select 1 from public.site_owners o where o.user_id = auth.uid()) then
    return jsonb_build_object('allowed', false);
  end if;

  d_from := greatest(d_from, d_to - 730);  -- two years at most
  t0 := d_from::timestamp at time zone 'Asia/Kolkata';
  t1 := (d_to + 1)::timestamp at time zone 'Asia/Kolkata';

  return jsonb_build_object(
    'allowed', true,
    'at', now(),
    'today_date', today,
    'from', d_from,
    'to', d_to,
    'first_day', (select min(day) from public.report_daily),
    'detail_from', today - 90,               -- older detail is deleted; daily totals stay
    'now_people', (select count(distinct visit) from public.site_events where at > now() - interval '5 minutes'),
    'half_hour_people', (select count(distinct visit) from public.site_events where at > now() - interval '30 minutes'),
    -- Each active person once, on the last page they used
    'now_pages', coalesce((
      select jsonb_agg(jsonb_build_object('page', p.page, 'people', p.people) order by p.people desc, p.page)
      from (select l.page, count(*) as people
            from (select distinct on (visit) visit, page from public.site_events
                  where at > now() - interval '5 minutes' order by visit, at desc, id desc) l
            group by l.page) p), '[]'),
    'totals', public.site_totals(d_from, d_to),
    'before', public.site_totals(d_from - (d_to - d_from + 1), d_from - 1),  -- the same number of days just before
    -- Every day chosen, with quiet days as zero
    'days', (
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'visits', coalesce(r.visits, 0), 'page_views', coalesce(r.page_views, 0),
               'saree_views', coalesce(r.saree_views, 0), 'bag_adds', coalesce(r.bag_adds, 0), 'orders', coalesce(r.orders, 0),
               'whatsapp_taps', coalesce(r.whatsapp_taps, 0), 'forms', coalesce(r.forms, 0)) order by d.day)
      from generate_series(d_from::timestamp, d_to::timestamp, interval '1 day') as d (day)
      left join public.report_daily r on r.day = d.day::date),
    -- Hour by hour when a single day is chosen
    'hours', case when d_from = d_to then (
      select jsonb_agg(coalesce(e.visits, 0) order by h.hour)
      from generate_series(0, 23) as h (hour)
      left join (select extract(hour from at at time zone 'Asia/Kolkata')::int as hour, count(distinct visit) as visits
                 from public.site_events where at >= t0 and at < t1 group by 1) e on e.hour = h.hour) end,
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object('page', p.page, 'visits', p.visits) order by p.visits desc, p.page)
      from (select page, count(distinct visit) as visits from public.site_events
            where name = 'page' and at >= t0 and at < t1 group by page order by visits desc, page limit 8) p), '[]'),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('source', s.source, 'visits', s.visits) order by s.visits desc, s.source)
      from (select source, count(distinct visit) as visits from public.site_events
            where name = 'land' and at >= t0 and at < t1 group by source order by visits desc, source limit 8) s), '[]'),
    'recent', coalesce((
      select jsonb_agg(jsonb_build_object('at', e.at, 'name', e.name, 'page', e.page, 'detail', e.detail, 'device', e.device) order by e.at desc, e.id desc)
      from (select * from public.site_events where name <> 'land' and at > now() - interval '1 day' order by at desc, id desc limit 12) e), '[]')
  );
end;
$$;
revoke all on function public.site_dashboard(date, date) from public, anon;
grant execute on function public.site_dashboard(date, date) to authenticated;
