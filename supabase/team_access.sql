-- MasterAdmin Agency Team Role & Project Assignment Schema
-- Run in Supabase SQL Editor for multi-seat Agency workspaces

create table if not exists public.workspace_project_assignments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  member_user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  can_view_credentials boolean not null default false,
  created_at timestamptz not null default now(),
  unique (workspace_id, member_user_id, project_id)
);

alter table public.workspace_project_assignments enable row level security;

drop policy if exists "Owners manage team project assignments" on public.workspace_project_assignments;
create policy "Owners manage team project assignments"
  on public.workspace_project_assignments
  for all
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_project_assignments.workspace_id
        and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_project_assignments.workspace_id
        and w.owner_id = auth.uid()
    )
  );

drop policy if exists "Members can view their own assignments" on public.workspace_project_assignments;
create policy "Members can view their own assignments"
  on public.workspace_project_assignments
  for select
  using (member_user_id = auth.uid());
