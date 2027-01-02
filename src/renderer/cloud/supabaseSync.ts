import type { PlanTier } from '../../shared/plans';
import type {
  Project,
  TeamActivityAction,
  TeamActivityLog,
  TeamMemberRecord,
  TeamPresenceItem,
  TeamTelemetrySnapshot,
} from '../../shared/types';
import { filterActivePresence } from '../../shared/teamAnalytics';

export interface CloudSession {
  accessToken: string;
  refreshToken: string;
  userId: string;
  email: string;
  plan: PlanTier;
  workspaceId: string | null;
  isTeamMember?: boolean;
  allowedProjectIds?: string[];
}

const SESSION_KEY = 'masteradmin_cloud_session_v1';

export class SupabaseCloudClient {
  constructor(
    private readonly supabaseUrl: string,
    private readonly anonKey: string,
  ) {}

  isConfigured(): boolean {
    return Boolean(this.supabaseUrl && this.anonKey);
  }

  getStoredSession(): CloudSession | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as CloudSession) : null;
    } catch {
      return null;
    }
  }

  clearSession(): void {
    localStorage.removeItem(SESSION_KEY);
  }

  async refreshProfile(session: CloudSession): Promise<CloudSession> {
    const active = await this.ensureFreshToken(session);
    const refreshed = await this.hydrateSession(
      active.accessToken,
      active.refreshToken,
      active.userId,
      active.email,
    );
    localStorage.setItem(SESSION_KEY, JSON.stringify(refreshed));
    return refreshed;
  }

  private async refreshAccessToken(session: CloudSession): Promise<CloudSession> {
    if (!session.refreshToken) return session;
    try {
      const res = await fetch(`${this.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify({ refresh_token: session.refreshToken }),
      });
      if (!res.ok) return session;
      const data = await res.json();
      if (!data?.access_token) return session;
      const next: CloudSession = {
        ...session,
        accessToken: data.access_token,
        refreshToken: data.refresh_token || session.refreshToken,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      return next;
    } catch {
      return session;
    }
  }

  private async ensureFreshToken(session: CloudSession): Promise<CloudSession> {
    // Check JWT exp claim locally; refresh if expiring within 60s
    try {
      const parts = session.accessToken.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (typeof payload?.exp === 'number' && payload.exp * 1000 - Date.now() < 60_000) {
          return this.refreshAccessToken(session);
        }
      }
    } catch {
      // ignore malformed JWT inspection
    }
    return session;
  }

  private headers(accessToken?: string): Record<string, string> {
    return {
      apikey: this.anonKey,
      Authorization: `Bearer ${accessToken ?? this.anonKey}`,
      'Content-Type': 'application/json',
    };
  }

  async signIn(email: string, password: string): Promise<CloudSession> {
    const res = await fetch(`${this.supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error_description || data?.msg || 'Giriş başarısız.');
    }

    const session = await this.hydrateSession(
      data.access_token,
      data.refresh_token,
      data.user.id,
      data.user.email,
    );
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  async signUp(email: string, password: string, fullName?: string): Promise<{ needsConfirmation: boolean; session: CloudSession | null }> {
    const res = await fetch(`${this.supabaseUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({
        email,
        password,
        data: { full_name: fullName ?? '' },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.msg || data?.error_description || 'Kayıt başarısız.');
    }

    if (!data.access_token) {
      return { needsConfirmation: true, session: null };
    }

    const session = await this.hydrateSession(
      data.access_token,
      data.refresh_token,
      data.user.id,
      data.user.email,
    );
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { needsConfirmation: false, session };
  }

  private async hydrateSession(
    accessToken: string,
    refreshToken: string,
    userId: string,
    email: string,
  ): Promise<CloudSession> {
    const emailEnc = encodeURIComponent(email.toLowerCase());
    const [profileRes, wsRes, memberRes] = await Promise.all([
      fetch(`${this.supabaseUrl}/rest/v1/profiles?id=eq.${userId}&select=plan`, {
        headers: this.headers(accessToken),
      }),
      fetch(`${this.supabaseUrl}/rest/v1/workspaces?owner_id=eq.${userId}&select=id&limit=1`, {
        headers: this.headers(accessToken),
      }),
      fetch(
        `${this.supabaseUrl}/rest/v1/team_members?member_email=ilike.${emailEnc}&status=eq.active&select=workspace_id,allowed_project_ids&limit=1`,
        {
          headers: this.headers(accessToken),
        },
      ),
    ]);

    const profiles = profileRes.ok ? ((await profileRes.json()) as { plan?: PlanTier }[]) : [];
    const workspaces = wsRes.ok ? ((await wsRes.json()) as { id: string }[]) : [];
    const memberships = memberRes.ok
      ? ((await memberRes.json()) as { workspace_id: string; allowed_project_ids?: string[] }[])
      : [];

    const activeMembership = memberships[0];
    const isTeamMember = Boolean(activeMembership?.workspace_id);

    return {
      accessToken,
      refreshToken,
      userId,
      email,
      plan: isTeamMember ? 'agency' : (profiles[0]?.plan ?? 'starter'),
      workspaceId: activeMembership?.workspace_id ?? workspaces[0]?.id ?? null,
      isTeamMember,
      allowedProjectIds: Array.isArray(activeMembership?.allowed_project_ids)
        ? activeMembership.allowed_project_ids
        : undefined,
    };
  }

  async pushProjects(session: CloudSession, projects: Project[]): Promise<void> {
    if (!session.workspaceId || projects.length === 0) return;

    // Team members update their assigned projects in place via PATCH (URL/client_id match)
    if (session.isTeamMember) {
      for (const p of projects) {
        await this.pushSingleProject(session, p);
      }
      return;
    }

    let active = await this.ensureFreshToken(session);
    // Security: never sync per-project proxy credentials to cloud
    const rows = projects.map((p) => {
      const { proxyUrl: _omitProxy, ...safePayload } = p;
      return {
        workspace_id: active.workspaceId,
        client_id: p.id,
        name: p.name,
        url: p.url,
        category: p.category,
        status: p.status ?? 'active',
        payload: safePayload,
        updated_at: new Date().toISOString(),
      };
    });

    const doPush = (token: string) =>
      fetch(`${this.supabaseUrl}/rest/v1/projects?on_conflict=workspace_id,client_id`, {
        method: 'POST',
        headers: {
          ...this.headers(token),
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify(rows),
      });

    let res = await doPush(active.accessToken);
    if (res.status === 401 && active.refreshToken) {
      active = await this.refreshAccessToken(active);
      res = await doPush(active.accessToken);
    }
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Bulut yükleme hatası (${res.status}): ${errBody.slice(0, 140)}`);
    }
  }

  async pushSingleProject(session: CloudSession, project: Project): Promise<void> {
    if (!session.workspaceId) return;
    const { proxyUrl: _omitProxy, ...safePayload } = project;
    const ws = encodeURIComponent(session.workspaceId);
    const urlEnc = encodeURIComponent(project.url);
    const nowIso = new Date().toISOString();

    // First try updating existing row in this workspace by URL (prevents cross-device duplicate rows!)
    const { res: patchRes } = await this.authedFetch(
      session,
      `/rest/v1/projects?workspace_id=eq.${ws}&url=eq.${urlEnc}&deleted_at=is.null&select=id,client_id`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          name: project.name,
          category: project.category,
          status: project.status ?? 'active',
          payload: safePayload,
          updated_at: nowIso,
        }),
      },
    );

    if (patchRes.ok) {
      const updated = (await patchRes.json().catch(() => [])) as { id?: string }[];
      if (Array.isArray(updated) && updated.length > 0) return;
    }

    // If not found yet and user is workspace owner, insert/upsert cleanly
    if (!session.isTeamMember) {
      await this.authedFetch(
        session,
        '/rest/v1/projects?on_conflict=workspace_id,client_id',
        {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({
            workspace_id: session.workspaceId,
            client_id: project.id,
            name: project.name,
            url: project.url,
            category: project.category,
            status: project.status ?? 'active',
            payload: safePayload,
            updated_at: nowIso,
          }),
        },
      );
    }
  }

  async pullProjects(session: CloudSession): Promise<Project[]> {
    if (!session.workspaceId) return [];
    let active = await this.ensureFreshToken(session);
    const doPull = (token: string) =>
      fetch(
        `${this.supabaseUrl}/rest/v1/projects?workspace_id=eq.${active.workspaceId}&deleted_at=is.null&select=client_id,payload,updated_at&order=updated_at.desc`,
        {
          headers: this.headers(token),
        },
      );

    let res = await doPull(active.accessToken);
    if (res.status === 401 && active.refreshToken) {
      active = await this.refreshAccessToken(active);
      res = await doPull(active.accessToken);
    }
    if (!res.ok) {
      throw new Error('Bulut projeleri indirilemedi.');
    }
    const rows = (await res.json()) as { client_id?: string; payload: Project }[];
    // Deduplicate by lowercase URL keeping the most recently updated row
    const seenUrls = new Set<string>();
    const list: Project[] = [];
    for (const r of rows) {
      if (!r?.payload?.url) continue;
      const key = r.payload.url.trim().toLowerCase();
      if (seenUrls.has(key)) continue;
      seenUrls.add(key);
      list.push(r.payload);
    }
    if (
      active.isTeamMember &&
      Array.isArray(active.allowedProjectIds) &&
      active.allowedProjectIds.length > 0
    ) {
      const allowed = new Set(active.allowedProjectIds);
      return list.filter((p) => allowed.has(p.id));
    }
    return list;
  }

  private async authedFetch(
    session: CloudSession,
    path: string,
    init: RequestInit = {},
  ): Promise<{ res: Response; session: CloudSession }> {
    let active = await this.ensureFreshToken(session);
    const makeReq = (token: string) =>
      fetch(`${this.supabaseUrl}${path}`, {
        ...init,
        headers: {
          ...this.headers(token),
          ...(init.headers as Record<string, string> | undefined),
        },
      });
    let res = await makeReq(active.accessToken);
    if (res.status === 401 && active.refreshToken) {
      active = await this.refreshAccessToken(active);
      res = await makeReq(active.accessToken);
    }
    return { res, session: active };
  }

  async fetchTeamTelemetry(session: CloudSession): Promise<TeamTelemetrySnapshot> {
    if (!session.workspaceId) {
      return { members: [], logs: [], presence: [], revokedForCurrentUser: false };
    }
    const ws = encodeURIComponent(session.workspaceId);
    const emailEnc = encodeURIComponent(session.email.toLowerCase());

    const [membersReq, logsReq, presenceReq, myStatusReq] = await Promise.allSettled([
      this.authedFetch(
        session,
        `/rest/v1/team_members?workspace_id=eq.${ws}&order=created_at.desc`,
      ),
      this.authedFetch(
        session,
        `/rest/v1/team_activity_logs?workspace_id=eq.${ws}&order=created_at.desc&limit=120`,
      ),
      this.authedFetch(
        session,
        `/rest/v1/team_presence?workspace_id=eq.${ws}&order=last_seen_at.desc`,
      ),
      this.authedFetch(
        session,
        `/rest/v1/team_members?member_email=ilike.${emailEnc}&status=eq.revoked&select=id&limit=1`,
      ),
    ]);

    const rawMembers =
      membersReq.status === 'fulfilled' && membersReq.value.res.ok
        ? ((await membersReq.value.res.json()) as Record<string, unknown>[])
        : [];
    const rawLogs =
      logsReq.status === 'fulfilled' && logsReq.value.res.ok
        ? ((await logsReq.value.res.json()) as Record<string, unknown>[])
        : [];
    const rawPresence =
      presenceReq.status === 'fulfilled' && presenceReq.value.res.ok
        ? ((await presenceReq.value.res.json()) as Record<string, unknown>[])
        : [];
    const revokedRows =
      myStatusReq.status === 'fulfilled' && myStatusReq.value.res.ok
        ? ((await myStatusReq.value.res.json()) as { id: string }[])
        : [];

    const members: TeamMemberRecord[] = rawMembers.map((r) => ({
      id: String(r.id ?? ''),
      workspaceId: String(r.workspace_id ?? ''),
      ownerId: String(r.owner_id ?? ''),
      memberEmail: String(r.member_email ?? ''),
      displayName: String(r.display_name ?? ''),
      role: r.role === 'manager' ? 'manager' : 'member',
      status: r.status === 'revoked' ? 'revoked' : 'active',
      allowedProjectIds: Array.isArray(r.allowed_project_ids)
        ? (r.allowed_project_ids as string[])
        : [],
      revokedAt: r.revoked_at ? String(r.revoked_at) : null,
      createdAt: String(r.created_at ?? new Date().toISOString()),
    }));

    const logs: TeamActivityLog[] = rawLogs.map((r) => ({
      id: String(r.id ?? ''),
      workspaceId: String(r.workspace_id ?? ''),
      memberEmail: String(r.member_email ?? ''),
      memberName: String(r.member_name ?? ''),
      projectId: String(r.project_id ?? ''),
      projectName: String(r.project_name ?? ''),
      action: (r.action as TeamActivityAction) ?? 'open',
      durationSeconds: Number(r.duration_seconds ?? 0),
      createdAt: String(r.created_at ?? new Date().toISOString()),
    }));

    const presence: TeamPresenceItem[] = filterActivePresence(
      rawPresence.map((r) => ({
        workspaceId: String(r.workspace_id ?? ''),
        memberEmail: String(r.member_email ?? ''),
        memberName: String(r.member_name ?? ''),
        projectId: String(r.project_id ?? ''),
        projectName: String(r.project_name ?? ''),
        startedAt: String(r.started_at ?? new Date().toISOString()),
        lastSeenAt: String(r.last_seen_at ?? new Date().toISOString()),
      })),
    );

    return {
      members,
      logs,
      presence,
      revokedForCurrentUser: revokedRows.length > 0,
    };
  }

  async inviteTeamMember(
    session: CloudSession,
    input: {
      email: string;
      displayName: string;
      role: 'member' | 'manager';
      allowedProjectIds: string[];
    },
  ): Promise<void> {
    if (!session.workspaceId) throw new Error('Bulut çalışma alanı bulunamadı.');
    const email = input.email.trim().toLowerCase();
    if (!email || !email.includes('@')) throw new Error('Geçerli bir e-posta adresi girin.');

    const { res } = await this.authedFetch(
      session,
      '/rest/v1/team_members?on_conflict=workspace_id,member_email',
      {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          workspace_id: session.workspaceId,
          owner_id: session.userId,
          member_email: email,
          display_name: input.displayName.trim() || email.split('@')[0],
          role: input.role,
          status: 'active',
          allowed_project_ids: input.allowedProjectIds,
          revoked_at: null,
        }),
      },
    );
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        text.includes('team_members')
          ? 'Supabase SQL Editöründe supabase/team_access.sql dosyasını çalıştırın.'
          : `Ekip üyesi eklenemedi (${res.status}).`,
      );
    }
  }

  async setTeamMemberStatus(
    session: CloudSession,
    memberId: string,
    status: 'active' | 'revoked',
  ): Promise<void> {
    const idEnc = encodeURIComponent(memberId);
    const { res } = await this.authedFetch(session, `/rest/v1/team_members?id=eq.${idEnc}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        status,
        revoked_at: status === 'revoked' ? new Date().toISOString() : null,
      }),
    });
    if (!res.ok) {
      throw new Error(`Üye durumu güncellenemedi (${res.status}).`);
    }
  }

  async updateTeamMemberProjects(
    session: CloudSession,
    memberId: string,
    allowedProjectIds: string[],
  ): Promise<void> {
    const idEnc = encodeURIComponent(memberId);
    const { res } = await this.authedFetch(
      session,
      `/rest/v1/team_members?id=eq.${idEnc}&select=id,allowed_project_ids`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          allowed_project_ids: allowedProjectIds,
        }),
      },
    );
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Proje atamaları kaydedilemedi (${res.status}): ${body.slice(0, 100)}`);
    }
    const updated = (await res.json().catch(() => [])) as { id?: string }[];
    if (!Array.isArray(updated) || updated.length === 0) {
      throw new Error(
        'Kayıt güncellenemedi (RLS yetkisi). Supabase hesabınızın bu çalışma alanının sahibi olduğundan emin olun.',
      );
    }
  }

  async removeTeamMember(session: CloudSession, memberId: string): Promise<void> {
    const idEnc = encodeURIComponent(memberId);
    const { res } = await this.authedFetch(session, `/rest/v1/team_members?id=eq.${idEnc}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' },
    });
    if (!res.ok) {
      throw new Error(`Üye silinemedi (${res.status}).`);
    }
  }

  async recordTeamActivity(
    session: CloudSession,
    input: {
      projectId: string;
      projectName: string;
      action: TeamActivityAction;
      durationSeconds?: number;
    },
  ): Promise<void> {
    if (!session.workspaceId) return;
    try {
      await this.authedFetch(session, '/rest/v1/team_activity_logs', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          workspace_id: session.workspaceId,
          member_email: session.email.toLowerCase(),
          member_name: session.email.split('@')[0],
          project_id: input.projectId,
          project_name: input.projectName,
          action: input.action,
          duration_seconds: Math.max(0, Math.round(input.durationSeconds ?? 0)),
        }),
      });
    } catch {
      // Non-blocking telemetry
    }
  }

  async upsertPresence(
    session: CloudSession,
    input: { projectId: string; projectName: string },
  ): Promise<void> {
    if (!session.workspaceId) return;
    try {
      const nowIso = new Date().toISOString();
      await this.authedFetch(
        session,
        '/rest/v1/team_presence?on_conflict=workspace_id,member_email,project_id',
        {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({
            workspace_id: session.workspaceId,
            member_email: session.email.toLowerCase(),
            member_name: session.email.split('@')[0],
            project_id: input.projectId,
            project_name: input.projectName,
            last_seen_at: nowIso,
          }),
        },
      );
    } catch {
      // Non-blocking telemetry
    }
  }

  async clearPresence(session: CloudSession, projectId: string): Promise<void> {
    if (!session.workspaceId) return;
    try {
      const ws = encodeURIComponent(session.workspaceId);
      const emailEnc = encodeURIComponent(session.email.toLowerCase());
      const pidEnc = encodeURIComponent(projectId);
      await this.authedFetch(
        session,
        `/rest/v1/team_presence?workspace_id=eq.${ws}&member_email=eq.${emailEnc}&project_id=eq.${pidEnc}`,
        {
          method: 'DELETE',
          headers: { Prefer: 'return=minimal' },
        },
      );
    } catch {
      // Non-blocking telemetry
    }
  }
}
