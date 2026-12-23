-- Babu Banarasi: private visitor dashboard (babubanarasi.com/dashboard)
-- Needs 0004_visits.sql. Run once in Supabase → SQL Editor. Safe to run again.
--
-- Then add yourself, using the email you sign in to the website with. Do that in the
-- SQL Editor only: this file is public, so don't save an email address in it.
--   insert into public.site_owners (user_id)
--   select id from auth.users where email = 'the email you sign in with'
--   on conflict do nothing;

-- Who may open the dashboard. Only editable here in Supabase, never from the website.
create table if not exists public.site_owners (
  user_id  uuid primary key references auth.users (id) on delete cascade
);
alter table public.site_owners enable row level security;
revoke all on public.site_owners from anon, authenticated;

-- Everything the page shows, in one call. Anyone who isn't an owner gets {"allowed": false}.
create or replace function public.site_dashboard()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if auth.uid() is null or not exists (select 1 from public.site_owners o where o.user_id = auth.uid()) then
    return jsonb_build_object('allowed', false);
  end if;

  return jsonb_build_object(
    'allowed', true,
    'at', now(),
    'now_people', (select count(distinct visit) from public.site_events where at > now() - interval '5 minutes'),
    'half_hour_people', (select count(distinct visit) from public.site_events where at > now() - interval '30 minutes'),
    -- Each active person once, on the last page they used
    'now_pages', coalesce((
      select jsonb_agg(jsonb_build_object('page', p.page, 'people', p.people) order by p.people desc, p.page)
      from (select l.page, count(*) as people
            from (select distinct on (visit) visit, page from public.site_events
                  where at > now() - interval '5 minutes' order by visit, at desc, id desc) l
            group by l.page) p), '[]'),
    -- The last 30 days, with quiet days as zero
    'days', (
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'visits', coalesce(r.visits, 0), 'page_views', coalesce(r.page_views, 0),
               'saree_views', coalesce(r.saree_views, 0), 'bag_adds', coalesce(r.bag_adds, 0), 'orders', coalesce(r.orders, 0),
               'whatsapp_taps', coalesce(r.whatsapp_taps, 0), 'forms', coalesce(r.forms, 0)) order by d.day)
      from generate_series((today - 29)::timestamp, today::timestamp, interval '1 day') as d (day)
      left join public.report_daily r on r.day = d.day::date),
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object('page', p.page, 'visits', p.visits) order by p.visits desc, p.page)
      from (select page, count(distinct visit) as visits from public.site_events
            where name = 'page' and at > now() - interval '30 days' group by page order by visits desc, page limit 8) p), '[]'),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('source', s.source, 'visits', s.visits) order by s.visits desc, s.source)
      from (select source, count(distinct visit) as visits from public.site_events
            where name = 'land' and at > now() - interval '30 days' group by source order by visits desc, source limit 8) s), '[]'),
    'recent', coalesce((
      select jsonb_agg(jsonb_build_object('at', e.at, 'name', e.name, 'page', e.page, 'detail', e.detail, 'device', e.device) order by e.at desc, e.id desc)
      from (select * from public.site_events where name <> 'land' and at > now() - interval '1 day' order by at desc, id desc limit 12) e), '[]')
  );
end;
$$;
revoke all on function public.site_dashboard() from public, anon;
grant execute on function public.site_dashboard() to authenticated;
