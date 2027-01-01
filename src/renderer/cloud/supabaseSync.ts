import type { PlanTier } from '../../shared/plans';
import type { Project } from '../../shared/types';

export interface CloudSession {
  accessToken: string;
  refreshToken: string;
  userId: string;
  email: string;
  plan: PlanTier;
  workspaceId: string | null;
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
    const [profileRes, wsRes] = await Promise.all([
      fetch(`${this.supabaseUrl}/rest/v1/profiles?id=eq.${userId}&select=plan`, {
        headers: this.headers(accessToken),
      }),
      fetch(`${this.supabaseUrl}/rest/v1/workspaces?select=id&limit=1`, {
        headers: this.headers(accessToken),
      }),
    ]);

    const profiles = profileRes.ok ? ((await profileRes.json()) as { plan?: PlanTier }[]) : [];
    const workspaces = wsRes.ok ? ((await wsRes.json()) as { id: string }[]) : [];

    return {
      accessToken,
      refreshToken,
      userId,
      email,
      plan: profiles[0]?.plan ?? 'starter',
      workspaceId: workspaces[0]?.id ?? null,
    };
  }

  async pushProjects(session: CloudSession, projects: Project[]): Promise<void> {
    if (!session.workspaceId) return;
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

  async pullProjects(session: CloudSession): Promise<Project[]> {
    if (!session.workspaceId) return [];
    let active = await this.ensureFreshToken(session);
    const doPull = (token: string) =>
      fetch(
        `${this.supabaseUrl}/rest/v1/projects?workspace_id=eq.${active.workspaceId}&deleted_at=is.null&select=payload`,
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
    const rows = (await res.json()) as { payload: Project }[];
    return rows.map((r) => r.payload).filter(Boolean);
  }
}
