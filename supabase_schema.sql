-- Supabase schema for the portfoliosystem project
-- Run this SQL in Supabase SQL editor or migration script.

create extension if not exists "pgcrypto";

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  note text,
  portfolio_date date,
  finish_date date,
  portfolio_group boolean default false,
  den_group boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists clients_name_idx on clients (lower(name));
create index if not exists clients_phone_idx on clients (phone);
