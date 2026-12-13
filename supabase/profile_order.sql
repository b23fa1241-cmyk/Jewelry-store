-- ============================================================
-- Захиалгын хүргэлтийн мэдээлэл + цуцлах
-- (profiles.last_name/first_name/phone, orders.customer_name/customer_phone/address
--  баганууд болон handle_new_user trigger аль хэдийн DB-д байгаа)
-- Supabase SQL Editor дээр ажиллуулна. Давтан ажиллуулсан ч алдаа гаргахгүй.
-- ============================================================

alter table profiles add column if not exists last_name text;
alter table profiles add column if not exists first_name text;
alter table orders add column if not exists customer_name text;
alter table orders add column if not exists customer_phone text;
alter table orders add column if not exists address text;

-- Захиалгын төлөвт 'cancelled' нэмэх
alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check
  check (status in ('pending', 'paid', 'cancelled'));

-- Хүргэлтийн мэдээлэл хадгалах (зөвхөн өөрийн, төлөгдөөгүй захиалга)
create or replace function public.set_order_delivery(
  p_order uuid, p_last_name text, p_first_name text, p_phone text, p_address text
) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_phone !~ '^[0-9]{8}$' then raise exception 'Утасны дугаар буруу байна'; end if;
  if length(trim(p_address)) < 10 then raise exception 'Хаяг хэт богино байна'; end if;
  update orders set
    customer_name = trim(p_last_name) || ' ' || trim(p_first_name),
    customer_phone = p_phone,
    address = trim(p_address)
  where id = p_order and user_id = auth.uid() and status = 'pending';
  if not found then raise exception 'Захиалга олдсонгүй'; end if;
end $$;

-- Захиалга цуцлах (төлөгдсөн захиалгыг цуцлахгүй)
create or replace function public.cancel_order(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update orders set status = 'cancelled'
  where id = p_order and user_id = auth.uid() and status = 'pending' and fulfilled_at is null;
  if not found then raise exception 'Цуцлах боломжгүй захиалга'; end if;
end $$;

grant execute on function public.set_order_delivery(uuid, text, text, text, text) to authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;

notify pgrst, 'reload schema';
