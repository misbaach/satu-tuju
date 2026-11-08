-- "Pengiriman Undangan": the team records that a guest was sent their invitation (by hand
-- through WhatsApp for now), shown as "Terkirim" on the guest list.
alter table public.guests add column invitation_sent_at timestamptz;
grant update (delivery_status, invitation_sent_at) on public.guests to authenticated;
