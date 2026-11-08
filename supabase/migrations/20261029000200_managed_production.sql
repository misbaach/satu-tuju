-- Invitations are made by the team, not by customers:
--   order (package + theme) -> paid -> customer submits their data (brief) -> team builds
--   it in the editor -> customer reviews: approve (published) or ask for a revision.
-- Customers may still change their link (slug); everything else is the team's job.

-- The theme the customer picked at checkout.
alter table public.orders add column theme_code text;

create type public.invitation_production as enum (
  'awaiting_brief',      -- paid; waiting for the customer's data
  'in_production',       -- the team is building it
  'awaiting_approval',   -- ready; waiting for the customer to approve
  'revision_requested',  -- the customer asked for changes
  'approved'             -- approved and published
);

alter table public.invitations
  add column production_status public.invitation_production not null default 'awaiting_brief',
  -- What the customer filled in (couple, events, photos, gift, guest list, notes).
  add column brief jsonb,
  add column brief_submitted_at timestamptz,
  add column revision_note text check (char_length(revision_note) <= 2000),
  add column review_requested_at timestamptz,
  add column approved_at timestamptz,
  add constraint invitations_brief_complete check ((brief is null) = (brief_submitted_at is null));

-- Existing invitations: published ones are done, the rest are being worked on.
update public.invitations
set production_status = case
  when published_at is not null then 'approved'::public.invitation_production
  when jsonb_typeof(draft_layout -> 'content') = 'array'
    and jsonb_array_length(draft_layout -> 'content') > 0 then 'in_production'
  else 'awaiting_brief'
end;

create index invitations_production_idx on public.invitations (production_status, created_at desc);

-- ---------------------------------------------------------------------------
-- Customers keep their update rights for the link and the share message only. Column
-- grants cannot tell admins from customers (both are "authenticated"), so a trigger does.
-- ---------------------------------------------------------------------------
create function private.guard_customer_invitation_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select private.is_admin())
     or current_setting('app.invitation_approval', true) = 'on' then
    return new;
  end if;
  if new.draft_layout is distinct from old.draft_layout
     or new.published_layout is distinct from old.published_layout
     or new.published_at is distinct from old.published_at
     or new.theme_id is distinct from old.theme_id then
    raise exception 'Isi undangan dikerjakan oleh tim kami.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger invitations_guard_customer_update
  before update on public.invitations
  for each row execute function private.guard_customer_invitation_update();

-- ---------------------------------------------------------------------------
-- Checkout now records the theme.
-- ---------------------------------------------------------------------------
drop function public.create_own_order(uuid);

create function public.create_own_order(p_package_id uuid, p_theme_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid := (select auth.uid());
  v_package public.packages%rowtype;
  v_code smallint;
  v_order_id uuid;
begin
  if v_customer_id is null then
    raise exception 'Masuk dulu untuk memesan.' using errcode = '42501';
  end if;

  select * into v_package from public.packages where id = p_package_id and is_active;
  if not found then
    raise exception 'Paket tidak tersedia.' using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.library_items
    where kind = 'theme' and code = p_theme_code and is_active and available_to_customers
  ) then
    raise exception 'Tema tidak tersedia.' using errcode = 'P0003';
  end if;

  if (
    select count(*) from public.orders
    where customer_id = v_customer_id and status = 'awaiting_payment'
  ) >= 3 then
    raise exception 'Selesaikan pembayaran pesanan sebelumnya dulu.' using errcode = 'P0001';
  end if;

  for attempt in 1..20 loop
    v_code := (1 + floor(random() * 999))::smallint;
    exit when not exists (
      select 1 from public.orders
      where unique_code = v_code and status in ('awaiting_payment', 'awaiting_verification')
    );
  end loop;

  insert into public.orders (
    customer_id, package_id, total_blast_quota, total_price_idr, created_by, unique_code, theme_code
  )
  values (
    v_customer_id, v_package.id, v_package.blast_quota, v_package.price_idr,
    v_customer_id, v_code, p_theme_code
  )
  returning id into v_order_id;

  return v_order_id;
end;
$$;

revoke execute on function public.create_own_order(uuid, text) from public, anon;
grant execute on function public.create_own_order(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Production steps. Each checks who may do it and from which status.
-- ---------------------------------------------------------------------------

-- Customer: send (or update) their data. Allowed until the invitation is approved.
create function public.submit_invitation_brief(p_invitation_id uuid, p_brief jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.invitations
  set
    brief = p_brief,
    brief_submitted_at = now(),
    production_status = case
      when production_status = 'awaiting_brief' then 'in_production'::public.invitation_production
      else production_status
    end,
    updated_at = now()
  where id = p_invitation_id
    and owner_id = (select auth.uid())
    and production_status <> 'approved';

  if not found then
    raise exception 'Data undangan tidak bisa diubah.' using errcode = 'P0001';
  end if;
end;
$$;

-- Admin: the draft is ready for the customer to look at.
-- Security definer: the status columns are not in the column grants of "authenticated".
create function public.request_invitation_review(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Hanya admin yang dapat mengirim undangan untuk ditinjau.' using errcode = '42501';
  end if;

  update public.invitations
  set production_status = 'awaiting_approval', review_requested_at = now(), updated_at = now()
  where id = p_invitation_id
    and production_status in ('in_production', 'revision_requested', 'awaiting_approval');

  if not found then
    raise exception 'Undangan belum bisa dikirim untuk ditinjau.' using errcode = 'P0001';
  end if;
end;
$$;

-- Customer: approve (publishes the draft as it is) or ask for changes with a note.
create function public.respond_invitation_review(
  p_invitation_id uuid,
  p_approve boolean,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated integer;
begin
  if not p_approve and coalesce(btrim(p_note), '') = '' then
    raise exception 'Tulis apa yang perlu diubah.' using errcode = 'P0004';
  end if;

  -- Lets the guard trigger accept the publish done on the customer's behalf.
  perform set_config('app.invitation_approval', 'on', true);

  update public.invitations
  set
    production_status = case when p_approve
      then 'approved'::public.invitation_production
      else 'revision_requested'::public.invitation_production end,
    revision_note = case when p_approve then revision_note else btrim(p_note) end,
    approved_at = case when p_approve then now() else approved_at end,
    published_layout = case when p_approve then draft_layout else published_layout end,
    published_at = case when p_approve then now() else published_at end,
    status = case when p_approve then 'active'::public.invitation_status else status end,
    updated_at = now()
  where id = p_invitation_id
    and owner_id = (select auth.uid())
    and production_status = 'awaiting_approval';
  -- Read before `perform`, which resets FOUND.
  get diagnostics v_updated = row_count;

  perform set_config('app.invitation_approval', 'off', true);

  if v_updated = 0 then
    raise exception 'Undangan ini tidak sedang menunggu persetujuan.' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.submit_invitation_brief(uuid, jsonb) from public, anon;
revoke execute on function public.request_invitation_review(uuid) from public, anon;
revoke execute on function public.respond_invitation_review(uuid, boolean, text) from public, anon;
grant execute on function public.submit_invitation_brief(uuid, jsonb) to authenticated;
grant execute on function public.request_invitation_review(uuid) to authenticated;
grant execute on function public.respond_invitation_review(uuid, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Dashboard cards: progress now follows production.
-- ---------------------------------------------------------------------------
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
  revision_note text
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
    i.revision_note
  from public.invitations i
  left join public.orders o on o.id = i.order_id
  left join public.packages p on p.id = o.package_id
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
