-- Dashboard "Undangan saya": one row per invitation of the caller with what the progress
-- steps need. Computed in the database so the dashboard never downloads whole layouts.
-- Runs as the caller (RLS applies) and is limited to the caller's own invitations, so
-- admins see only theirs here too.
create function public.list_my_invitations()
returns table (
  id uuid,
  slug text,
  link_mode public.link_mode,
  package_name text,
  cover_title text,
  published_at timestamptz,
  has_draft boolean,
  has_unpublished_changes boolean,
  guest_count integer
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
    (
      select block -> 'props' ->> 'title'
      from jsonb_array_elements(
        case jsonb_typeof(i.draft_layout -> 'content')
          when 'array' then i.draft_layout -> 'content'
          else '[]'::jsonb
        end
      ) as block
      where block ->> 'type' = 'cover'
      limit 1
    ),
    i.published_at,
    coalesce(
      jsonb_typeof(i.draft_layout -> 'content') = 'array'
        and jsonb_array_length(i.draft_layout -> 'content') > 0,
      false
    ),
    -- Only meaningful once published; an unpublished draft is "not published", not "changed".
    i.published_layout is not null and i.draft_layout is distinct from i.published_layout,
    (select count(*)::integer from public.guests g where g.invitation_id = i.id)
  from public.invitations i
  -- Left joins: a package an admin has since deactivated is hidden by RLS, the invitation is not.
  left join public.orders o on o.id = i.order_id
  left join public.packages p on p.id = o.package_id
  where i.owner_id = (select auth.uid())
    and i.status <> 'archived'
  order by i.created_at desc;
$$;

revoke execute on function public.list_my_invitations() from public, anon;
grant execute on function public.list_my_invitations() to authenticated;
