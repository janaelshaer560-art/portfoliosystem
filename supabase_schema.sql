-- Supabase schema for the portfoliosystem project
-- Run this SQL in Supabase SQL editor or migration script.

drop table if exists bookings cascade;
drop table if exists addons cascade;
drop table if exists clients cascade;

create extension if not exists "pgcrypto";

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  contract_date date,
  note text,
  portfolio_date date,
  finish_date date,
  portfolio_group boolean default false,
  portfolio_review_returned boolean default false,
  den_group boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table clients add column if not exists contract_date date;
alter table clients add column if not exists portfolio_review_returned boolean default false;

create index if not exists clients_name_idx on clients (lower(name));
create index if not exists clients_phone_idx on clients (phone);

-- Enable Row Level Security on the clients table
alter table clients enable row level security;

-- Allow unauthenticated (anon) users to read all clients
create policy "Allow anon read all clients" on clients
  for select
  to anon
  using (true);

-- Allow unauthenticated users to insert new clients
create policy "Allow anon insert clients" on clients
  for insert
  to anon
  with check (true);

-- Allow unauthenticated users to update clients
create policy "Allow anon update clients" on clients
  for update
  to anon
  using (true)
  with check (true);

-- Allow unauthenticated users to delete clients
create policy "Allow anon delete clients" on clients
  for delete
  to anon
  using (true);

-- Create bookings table
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  client_name text,
  booking_date date not null,
  rooms integer default 1,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_client_id_idx on bookings (client_id);
create index if not exists bookings_date_idx on bookings (booking_date);

-- Enable RLS on bookings table
alter table bookings enable row level security;

-- Allow anon users to read, insert, update, delete bookings
create policy "Allow anon read bookings" on bookings
  for select
  to anon
  using (true);

create policy "Allow anon insert bookings" on bookings
  for insert
  to anon
  with check (true);

create policy "Allow anon update bookings" on bookings
  for update
  to anon
  using (true)
  with check (true);

create policy "Allow anon delete bookings" on bookings
  for delete
  to anon
  using (true);

-- Create addons table
create table if not exists addons (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  client_name text,
  name text not null,
  description text,
  price numeric default 0,
  currency text default 'ج.م',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists addons_client_id_idx on addons (client_id);

-- Enable RLS on addons table
alter table addons enable row level security;

-- Allow anon users to read, insert, update, delete addons
create policy "Allow anon read addons" on addons
  for select
  to anon
  using (true);

create policy "Allow anon insert addons" on addons
  for insert
  to anon
  with check (true);

create policy "Allow anon update addons" on addons
  for update
  to anon
  using (true)
  with check (true);

create policy "Allow anon delete addons" on addons
  for delete
  to anon
  using (true);
