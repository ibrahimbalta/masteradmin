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
    const refreshed = await this.hydrateSession(
      session.accessToken,
      session.refreshToken,
      session.userId,
      session.email,
    );
    localStorage.setItem(SESSION_KEY, JSON.stringify(refreshed));
    return refreshed;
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
    const rows = projects.map((p) => ({
      workspace_id: session.workspaceId,
      client_id: p.id,
      name: p.name,
      url: p.url,
      category: p.category,
      status: p.status ?? 'active',
      payload: p,
      updated_at: new Date().toISOString(),
    }));

    const res = await fetch(
      `${this.supabaseUrl}/rest/v1/projects?on_conflict=workspace_id,client_id`,
      {
        method: 'POST',
        headers: {
          ...this.headers(session.accessToken),
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify(rows),
      },
    );
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Bulut yükleme hatası (${res.status}): ${errBody.slice(0, 140)}`);
    }
  }

  async pullProjects(session: CloudSession): Promise<Project[]> {
    if (!session.workspaceId) return [];
    const res = await fetch(
      `${this.supabaseUrl}/rest/v1/projects?workspace_id=eq.${session.workspaceId}&deleted_at=is.null&select=payload`,
      {
        headers: this.headers(session.accessToken),
      },
    );
    if (!res.ok) {
      throw new Error('Bulut projeleri indirilemedi.');
    }
    const rows = (await res.json()) as { payload: Project }[];
    return rows.map((r) => r.payload).filter(Boolean);
  }
}
