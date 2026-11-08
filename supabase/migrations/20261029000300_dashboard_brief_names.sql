-- Dashboard cards: show the couple and date the customer sent (not the theme's sample
-- names) and the theme they ordered.
drop function public.list_my_invitations();

create function public.list_my_invitations()
returns table (
  id uuid,
  slug text,
  link_mode public.link_mode,
  package_name text,
  cover_title text,
  cover_date text,
  theme jsonb,
  published_at timestamptz,
  has_draft boolean,
  has_unpublished_changes boolean,
  guest_count integer,
  production_status public.invitation_production,
  brief_submitted_at timestamptz,
  revision_note text,
  -- "Andi & Ani" from the customer's data; null before it is sent.
  couple_names text,
  -- ISO date of the first event in the customer's data.
  event_date text,
  theme_name text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    i.id,
    i.slug,
    i.link_mode,
    p.name,
    cover.props ->> 'title',
    cover.props ->> 'dateText',
    i.draft_layout -> 'root' -> 'props',
    i.published_at,
    coalesce(
      jsonb_typeof(i.draft_layout -> 'content') = 'array'
        and jsonb_array_length(i.draft_layout -> 'content') > 0,
      false
    ),
    i.published_layout is not null and i.draft_layout is distinct from i.published_layout,
    (select count(*)::integer from public.guests g where g.invitation_id = i.id),
    i.production_status,
    i.brief_submitted_at,
    i.revision_note,
    case when i.brief is not null then
      (i.brief -> 'groom' ->> 'nickname') || ' & ' || (i.brief -> 'bride' ->> 'nickname')
    end,
    i.brief -> 'events' -> 0 ->> 'date',
    t.name
  from public.invitations i
  left join public.orders o on o.id = i.order_id
  left join public.packages p on p.id = o.package_id
  left join public.library_items t
    on t.kind = 'theme' and (t.code = o.theme_code or (o.theme_code is null and t.id = i.theme_id))
  left join lateral (
    select block -> 'props' as props
    from jsonb_array_elements(
      case jsonb_typeof(i.draft_layout -> 'content')
        when 'array' then i.draft_layout -> 'content'
        else '[]'::jsonb
      end
    ) as block
    where block ->> 'type' = 'cover'
    limit 1
  ) cover on true
  where i.owner_id = (select auth.uid())
    and i.status <> 'archived'
  order by i.created_at desc;
$$;

revoke execute on function public.list_my_invitations() from public, anon;
grant execute on function public.list_my_invitations() to authenticated;
