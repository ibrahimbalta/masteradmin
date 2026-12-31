-- MasterAdmin SuperAdmin Panel Migration
-- Run this once in Supabase SQL Editor

alter table public.profiles
  add column if not exists is_superadmin boolean not null default false;

-- Grant SuperAdmin access to your owner account
update public.profiles
set is_superadmin = true, plan = 'agency'
where email = 'ibrahimbaltacioglu52@gmail.com';

-- Secure RPC: List all users & their synced project counts (SuperAdmin only)
create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  full_name text,
  plan text,
  subscription_status text,
  created_at timestamptz,
  project_count bigint
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_superadmin = true
  ) then
    raise exception 'Access denied: SuperAdmin only';
  end if;

  return query
  select
    pr.id,
    pr.email,
    coalesce(pr.full_name, '') as full_name,
    pr.plan,
    coalesce(pr.subscription_status, 'inactive') as subscription_status,
    pr.created_at,
    coalesce((
      select count(*)
      from public.projects proj
      join public.workspaces ws on ws.id = proj.workspace_id
      where ws.owner_id = pr.id and proj.deleted_at is null
    ), 0) as project_count
  from public.profiles pr
  order by pr.created_at desc;
end;
$$;

-- Secure RPC: Change any user's subscription plan (SuperAdmin only)
create or replace function public.admin_set_user_plan(
  target_user_id uuid,
  new_plan text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_superadmin = true
  ) then
    raise exception 'Access denied: SuperAdmin only';
  end if;

  if new_plan not in ('starter', 'pro', 'agency') then
    raise exception 'Invalid plan: %', new_plan;
  end if;

  update public.profiles
  set
    plan = new_plan,
    subscription_status = case when new_plan = 'starter' then 'inactive' else 'active' end,
    updated_at = now()
  where id = target_user_id;
end;
$$;

-- Early Access / Pro & Agency Waitlist Requests Table
create table if not exists public.waitlist_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  plan text not null default 'Pro',
  project_count text not null default '6-20',
  created_at timestamptz not null default now()
);

alter table public.waitlist_requests enable row level security;

drop policy if exists "Anyone can submit waitlist request" on public.waitlist_requests;
create policy "Anyone can submit waitlist request"
  on public.waitlist_requests for insert
  to anon, authenticated
  with check (true);

create or replace function public.admin_list_waitlist()
returns table (
  id uuid,
  email text,
  plan text,
  project_count text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_superadmin = true
  ) then
    raise exception 'Access denied: SuperAdmin only';
  end if;

  return query
  select w.id, w.email, w.plan, w.project_count, w.created_at
  from public.waitlist_requests w
  order by w.created_at desc;
end;
$$;

create or replace function public.admin_delete_waitlist(target_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_superadmin = true
  ) then
    raise exception 'Access denied: SuperAdmin only';
  end if;

  delete from public.waitlist_requests where id = target_id;
end;
$$;
