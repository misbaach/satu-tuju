-- One query for the guest list's RSVP cards: totals and per-event counts.
create function public.invitation_rsvp_summary(p_invitation_id uuid)
returns table (
  total integer,
  opened integer,
  attending integer,
  not_attending integer,
  extra_pax integer,
  events jsonb
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    stats.total,
    stats.opened,
    stats.attending,
    stats.not_attending,
    stats.extra_pax,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object('title', e.title, 'guests', e.guests, 'pax', e.pax)
          order by e.title
        )
        from (
          select
            event.title,
            count(*)::integer as guests,
            coalesce(sum(g.rsvp_pax), 0)::integer as pax
          from public.guests g
          cross join lateral unnest(g.rsvp_events) as event (title)
          where g.invitation_id = p_invitation_id
            and g.rsvp_status = 'attending'
          group by event.title
        ) e
      ),
      '[]'::jsonb
    ) as events
  from (
    select
      count(*)::integer as total,
      count(*) filter (where g.open_count > 0)::integer as opened,
      count(*) filter (where g.rsvp_status = 'attending')::integer as attending,
      count(*) filter (where g.rsvp_status = 'not_attending')::integer as not_attending,
      coalesce(sum(g.rsvp_pax - 1) filter (where g.rsvp_status = 'attending'), 0)::integer as extra_pax
    from public.guests g
    where g.invitation_id = p_invitation_id
  ) stats;
$$;

revoke execute on function public.invitation_rsvp_summary(uuid) from public, anon;
grant execute on function public.invitation_rsvp_summary(uuid) to authenticated;

drop function if exists public.invitation_guest_stats(uuid);
drop function if exists public.invitation_rsvp_by_event(uuid);
