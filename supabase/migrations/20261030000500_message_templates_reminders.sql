-- "Custom Template WhatsApp" and "Auto Wedding Day Reminder".
-- Templates (invitation, reminder, thank you) belong to one invitation. Reminders and
-- thank-you messages are scheduled per guest (n days before / after the main event at a
-- time of day); until the WhatsApp Cloud API is connected the team sends the due ones by
-- hand and they are marked as sent.

create type public.message_template_kind as enum ('invitation', 'reminder', 'thank_you');

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  kind public.message_template_kind not null,
  title text not null check (char_length(btrim(title)) between 1 and 60),
  -- WhatsApp template limits: 512 characters, 10 lines.
  body text not null check (
    char_length(btrim(body)) between 1 and 512
    and cardinality(string_to_array(body, E'\n')) <= 10
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index message_templates_invitation_idx on public.message_templates (invitation_id, kind);

create trigger message_templates_set_updated_at before update on public.message_templates
  for each row execute function private.set_updated_at();

create type public.scheduled_message_kind as enum ('reminder', 'thank_you');

create table public.scheduled_messages (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null,
  guest_id uuid not null,
  kind public.scheduled_message_kind not null,
  -- Days before the main event (reminder) or after it (thank you).
  offset_days smallint not null check (offset_days between 0 and 30),
  send_time time not null,
  -- A built-in template ("builtin:formal") or a message_templates id.
  template_key text not null check (char_length(template_key) between 1 and 60),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint scheduled_messages_guest_kind_key unique (guest_id, kind),
  constraint scheduled_messages_guest_fkey foreign key (guest_id, invitation_id)
    references public.guests (id, invitation_id) on delete cascade
);
create index scheduled_messages_invitation_idx on public.scheduled_messages (invitation_id, kind);

alter table public.message_templates enable row level security;
alter table public.scheduled_messages enable row level security;

create policy "message_templates: read own or admin" on public.message_templates
  for select to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );
create policy "message_templates: write admin" on public.message_templates
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "scheduled_messages: read own or admin" on public.scheduled_messages
  for select to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );
create policy "scheduled_messages: write admin" on public.scheduled_messages
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

revoke all on public.message_templates, public.scheduled_messages from anon;
revoke insert, update on public.message_templates, public.scheduled_messages from authenticated;
grant insert (invitation_id, kind, title, body) on public.message_templates to authenticated;
grant update (title, body) on public.message_templates to authenticated;
grant insert (invitation_id, guest_id, kind, offset_days, send_time, template_key, sent_at)
  on public.scheduled_messages to authenticated;
grant update (offset_days, send_time, template_key, sent_at) on public.scheduled_messages to authenticated;
