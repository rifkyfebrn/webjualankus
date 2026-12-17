-- Run once in Supabase Dashboard > SQL Editor.
-- Orders are insert-only from the storefront. Only a lookup by the random
-- invoice can read a small, non-contact subset. Full records stay in the
-- authenticated Supabase dashboard.

create table if not exists public.orders (
  invoice text primary key check (invoice ~ '^PDS-[A-F0-9]{32}$'),
  product text not null check (length(product) between 1 and 200),
  base_price bigint not null check (base_price > 0),
  unique_code smallint not null check (unique_code between 1 and 999),
  total bigint generated always as (base_price + unique_code) stored,
  customer text not null check (length(customer) between 1 and 160),
  whatsapp text not null check (length(whatsapp) between 9 and 24),
  email text not null check (length(email) between 3 and 320),
  note text not null default '' check (length(note) <= 2000),
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'paid', 'expired', 'failed'));

revoke all on table public.orders from anon, authenticated;
grant insert on table public.orders to anon, authenticated;

drop policy if exists "storefront can create pending orders" on public.orders;
create policy "storefront can create pending orders"
  on public.orders for insert to anon, authenticated
  with check (
    status = 'pending'
    and created_at <= now() + interval '1 minute'
    and created_at >= now() - interval '10 minutes'
  );

create or replace function public.get_order_by_invoice(p_invoice text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'invoice', invoice,
    'product', product,
    'base_price', base_price,
    'unique_code', unique_code,
    'total', total,
    'customer', customer,
    'status', status,
    'created_at', created_at
  )
  from public.orders
  where invoice = p_invoice;
$$;

revoke all on function public.get_order_by_invoice(text) from public;
grant execute on function public.get_order_by_invoice(text) to anon, authenticated;
