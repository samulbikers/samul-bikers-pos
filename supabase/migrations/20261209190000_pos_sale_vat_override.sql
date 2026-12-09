-- Let the till save VAT-free (or custom-rate) totals on a sale.
-- pos_complete_sale keeps its built-in 16% VAT, so the POS corrects the
-- stored figures when the admin switches VAT off or changes the rate.

create or replace function public.pos_set_sale_vat(
  p_sale_id uuid,
  p_vat numeric,
  p_total numeric
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.pos_sales
  set vat = greatest(coalesce(p_vat, 0), 0),
      total = greatest(coalesce(p_total, subtotal - discount), 0)
  where id = p_sale_id;
$$;

revoke all on function public.pos_set_sale_vat(uuid, numeric, numeric) from public;
grant execute on function public.pos_set_sale_vat(uuid, numeric, numeric) to anon, authenticated;
