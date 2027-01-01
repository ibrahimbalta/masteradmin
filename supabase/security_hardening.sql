-- MasterAdmin Security Hardening & Performance Indexes Migration
-- Run this once in Supabase SQL Editor (https://supabase.com/dashboard)

-- 1. CRITICAL: Prevent self-service Privilege Escalation on public.profiles
-- Regular authenticated users must NOT be able to modify plan, is_superadmin,
-- subscription_status, lemon_customer_id, lemon_subscription_id, or current_period_end.
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow service_role (Edge Functions / Dashboard) and SECURITY DEFINER admin RPCs
  -- where current_user is postgres/supabase_admin and auth.role() != 'authenticated'
  if coalesce(auth.role(), '') = 'authenticated' then
    if new.plan is distinct from old.plan
      or new.is_superadmin is distinct from old.is_superadmin
      or new.subscription_status is distinct from old.subscription_status
      or new.lemon_customer_id is distinct from old.lemon_customer_id
      or new.lemon_subscription_id is distinct from old.lemon_subscription_id
      or new.current_period_end is distinct from old.current_period_end
    then
      raise exception 'Forbidden: privileged profile fields cannot be modified directly.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_privilege_escalation on public.profiles;
create trigger trg_prevent_profile_privilege_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_profile_privilege_escalation();

-- 2. Add missing RLS policy for uptime_checks
drop policy if exists "Members can view workspace uptime checks" on public.uptime_checks;
create policy "Members can view workspace uptime checks"
  on public.uptime_checks for select
  using (
    project_id in (
      select p.id from public.projects p
      where p.workspace_id in (select id from public.workspaces where owner_id = auth.uid())
         or p.workspace_id in (select workspace_id from public.workspace_members where user_id = auth.uid())
    )
  );

-- 3. Input validation constraints on waitlist_requests
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'waitlist_email_valid'
  ) then
    alter table public.waitlist_requests
      add constraint waitlist_email_valid
      check (char_length(email) between 5 and 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
  end if;
end $$;

-- 4. Targeted Performance Indexes for Multi-Tenant RLS & Admin Queries
create index if not exists idx_workspaces_owner_id
  on public.workspaces (owner_id);

create index if not exists idx_workspace_members_user_id
  on public.workspace_members (user_id);

create index if not exists idx_projects_workspace_active
  on public.projects (workspace_id, deleted_at);

create index if not exists idx_waitlist_requests_created_at
  on public.waitlist_requests (created_at desc);
