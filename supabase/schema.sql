-- MasterAdmin Cloud Sync, Teams, Uptime & Lemon Squeezy Subscriptions Schema
-- Run this in Supabase SQL Editor (https://supabase.com/dashboard)

create extension if not exists pgcrypto;

-- 1. User Profiles & Subscription Plan
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  plan text not null default 'starter' check (plan in ('starter', 'pro', 'agency')),
  lemon_customer_id text,
  lemon_subscription_id text,
  subscription_status text default 'inactive',
  current_period_end timestamptz,
  telegram_chat_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Workspaces (Personal or Agency Team)
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'My Workspace',
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

-- 3. Synced Projects (Offline-First JSONB payload + indexed metadata)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id text not null,
  name text not null,
  url text not null,
  category text not null default 'Genel',
  status text not null default 'active',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (workspace_id, client_id)
);

-- 4. Zero-Knowledge Encrypted Credentials Vault (AES-GCM encrypted client-side)
create table if not exists public.encrypted_credentials (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_client_id text not null,
  ciphertext text not null,
  iv text not null,
  salt text not null,
  updated_at timestamptz not null default now(),
  unique (workspace_id, project_client_id)
);

-- 5. Background 24/7 Uptime Checks History (Pro & Agency)
create table if not exists public.uptime_checks (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  status text not null check (status in ('up', 'down')),
  status_code int,
  latency_ms int,
  checked_at timestamptz not null default now()
);

create index if not exists idx_uptime_checks_project_time
  on public.uptime_checks (project_id, checked_at desc);

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.encrypted_credentials enable row level security;
alter table public.uptime_checks enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Members can view their memberships"
  on public.workspace_members for select using (user_id = auth.uid());

create policy "Members can view their workspaces"
  on public.workspaces for select using (
    owner_id = auth.uid() or id in (
      select workspace_id from public.workspace_members where user_id = auth.uid()
    )
  );

create policy "Members can manage workspace projects"
  on public.projects for all
  using (
    workspace_id in (select id from public.workspaces where owner_id = auth.uid())
    or workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid())
  )
  with check (
    workspace_id in (select id from public.workspaces where owner_id = auth.uid())
    or workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid())
  );

create policy "Members can manage workspace credentials"
  on public.encrypted_credentials for all
  using (
    workspace_id in (select id from public.workspaces where owner_id = auth.uid())
    or workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid())
  )
  with check (
    workspace_id in (select id from public.workspaces where owner_id = auth.uid())
    or workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid())
  );

-- Auto-create profile & personal workspace on new user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_ws_id uuid;
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));

  insert into public.workspaces (owner_id, name)
  values (new.id, 'Personal Workspace')
  returning id into new_ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_ws_id, new.id, 'owner');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
