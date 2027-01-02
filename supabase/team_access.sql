-- ============================================================================
-- MasterProAdmin v3.6 — Agency Team Suite (Audit Log, Live Presence, Kill Switch)
-- Run this SQL once in Supabase SQL Editor (idempotent / safe to re-run)
-- ============================================================================

-- 1. Team Members & Remote Access Kill Switch
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  member_email text not null,
  display_name text not null default '',
  role text not null default 'member' check (role in ('member', 'manager')),
  status text not null default 'active' check (status in ('active', 'revoked')),
  allowed_project_ids text[] not null default '{}',
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (workspace_id, member_email)
);

-- 2. Live Team Activity & Time Tracking Audit Log (Metadata only — never passwords)
create table if not exists public.team_activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  member_email text not null,
  member_name text not null default '',
  project_id text not null,
  project_name text not null,
  action text not null check (action in ('open', 'close', 'task_done', 'screenshot', 'revoke')),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  created_at timestamptz not null default now()
);

-- 3. Live Presence ("Who is currently inside which panel?")
create table if not exists public.team_presence (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  member_email text not null,
  member_name text not null default '',
  project_id text not null,
  project_name text not null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (workspace_id, member_email, project_id)
);

-- Performance Indexes
create index if not exists idx_team_members_workspace on public.team_members (workspace_id, status);
create index if not exists idx_team_members_email on public.team_members (lower(member_email), status);
create index if not exists idx_team_logs_workspace_created on public.team_activity_logs (workspace_id, created_at desc);
create index if not exists idx_team_logs_project on public.team_activity_logs (workspace_id, project_id);
create index if not exists idx_team_presence_workspace on public.team_presence (workspace_id, last_seen_at desc);

-- Enable Row-Level Security (RLS)
alter table public.team_members enable row level security;
alter table public.team_activity_logs enable row level security;
alter table public.team_presence enable row level security;

-- Helper: check if current user belongs to a workspace (owner or active member)
create or replace function public.is_workspace_participant(target_ws uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspaces w
    where w.id = target_ws and w.owner_id = auth.uid()
  )
  or exists (
    select 1 from public.team_members tm
    where tm.workspace_id = target_ws
      and lower(tm.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and tm.status = 'active'
  );
$$;

-- RLS: team_members
drop policy if exists "Owners manage team members" on public.team_members;
create policy "Owners manage team members"
  on public.team_members
  for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Members can inspect their own membership status" on public.team_members;
create policy "Members can inspect their own membership status"
  on public.team_members
  for select
  using (lower(member_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- RLS: team_activity_logs
drop policy if exists "Workspace participants read activity logs" on public.team_activity_logs;
create policy "Workspace participants read activity logs"
  on public.team_activity_logs
  for select
  using (public.is_workspace_participant(workspace_id));

drop policy if exists "Workspace participants insert own activity logs" on public.team_activity_logs;
create policy "Workspace participants insert own activity logs"
  on public.team_activity_logs
  for insert
  with check (
    public.is_workspace_participant(workspace_id)
    and lower(member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

-- RLS: team_presence
drop policy if exists "Workspace participants read live presence" on public.team_presence;
create policy "Workspace participants read live presence"
  on public.team_presence
  for select
  using (public.is_workspace_participant(workspace_id));

drop policy if exists "Workspace participants upsert own presence" on public.team_presence;
create policy "Workspace participants upsert own presence"
  on public.team_presence
  for all
  using (
    public.is_workspace_participant(workspace_id)
    and lower(member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
  with check (
    public.is_workspace_participant(workspace_id)
    and lower(member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

-- RLS: Allow active team members to read assigned projects from their agency workspace
drop policy if exists "Active team members read assigned agency projects" on public.projects;
create policy "Active team members read assigned agency projects"
  on public.projects
  for select
  using (
    exists (
      select 1 from public.team_members tm
      where tm.workspace_id = projects.workspace_id
        and lower(tm.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        and tm.status = 'active'
        and (
          coalesce(array_length(tm.allowed_project_ids, 1), 0) = 0
          or projects.client_id = any(tm.allowed_project_ids)
          or (projects.payload ->> 'id') = any(tm.allowed_project_ids)
        )
    )
  );

-- RLS: Allow active team members to update tasks/logs/notes on their assigned agency projects
drop policy if exists "Active team members update assigned agency projects" on public.projects;
create policy "Active team members update assigned agency projects"
  on public.projects
  for update
  using (
    exists (
      select 1 from public.team_members tm
      where tm.workspace_id = projects.workspace_id
        and lower(tm.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        and tm.status = 'active'
        and (
          coalesce(array_length(tm.allowed_project_ids, 1), 0) = 0
          or projects.client_id = any(tm.allowed_project_ids)
          or (projects.payload ->> 'id') = any(tm.allowed_project_ids)
        )
    )
  )
  with check (
    exists (
      select 1 from public.team_members tm
      where tm.workspace_id = projects.workspace_id
        and lower(tm.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        and tm.status = 'active'
        and (
          coalesce(array_length(tm.allowed_project_ids, 1), 0) = 0
          or projects.client_id = any(tm.allowed_project_ids)
          or (projects.payload ->> 'id') = any(tm.allowed_project_ids)
        )
    )
  );
