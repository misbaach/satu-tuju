-- Basic now includes the countdown: invitations whose package includes it show it.
update public.invitations i
set countdown_enabled = true
from public.orders o
join public.packages p on p.id = o.package_id
where o.id = i.order_id and p.includes_countdown and not i.countdown_enabled;
