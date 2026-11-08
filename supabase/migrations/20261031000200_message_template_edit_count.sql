-- "Whatsapp Template": at most five edits per custom template, like WhatsApp's own
-- template editor. The count follows the row and is bumped by the trigger.

alter table public.message_templates
  add column edit_count smallint not null default 0
    check (edit_count between 0 and 5);

create function private.count_message_template_edit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.title is distinct from old.title or new.body is distinct from old.body then
    if old.edit_count >= 5 then
      raise exception 'Batas edit template sudah tercapai (5 kali).'
        using errcode = 'P0001';
    end if;
    new.edit_count := old.edit_count + 1;
  end if;
  return new;
end;
$$;

create trigger message_templates_count_edit
  before update on public.message_templates
  for each row execute function private.count_message_template_edit();
