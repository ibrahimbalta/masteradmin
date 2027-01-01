import { generateGeminiClientReport } from '../../shared/aiReport';
import type {
  AiSettings,
  AppSettings,
  CredentialSummary,
  LockState,
  MasterAdminApi,
  NotificationSettings,
  Project,
  ProjectCredentials,
  ProjectInput,
  SettingsPatch,
  TabsSnapshot,
  UptimeResult,
} from '../../shared/types';
import { normalizeAdminUrl } from '../../shared/url';

const STORAGE_KEYS = {
  projects: 'masteradmin_mobile_projects_v1',
  settings: 'masteradmin_mobile_settings_v1',
  credentials: 'masteradmin_mobile_credentials_v1',
  pinHash: 'masteradmin_mobile_pin_hash_v1',
};

interface StoredSettings {
  lockOnStartup: boolean;
  closeToTray: boolean;
  theme: AppSettings['theme'];
  language: 'tr' | 'en';
  notifications: NotificationSettings;
  ai: AiSettings;
}

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  telegramBotToken: '',
  telegramChatId: '',
  webhookUrl: '',
  notifyOnDown: true,
  notifyOnRenewalDays: 7,
};

const DEFAULT_AI: AiSettings = {
  geminiApiKey: '',
  aiTone: 'formal',
};

const DEFAULT_SETTINGS: StoredSettings = {
  lockOnStartup: false,
  closeToTray: true,
  theme: 'light',
  language: 'tr',
  notifications: { ...DEFAULT_NOTIFICATIONS },
  ai: { ...DEFAULT_AI },
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function hashPin(pin: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`masteradmin::${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(`ma:${pin}`);
}

async function openExternalUrl(url: string): Promise<void> {
  const safe = normalizeAdminUrl(url);
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url: safe, presentationStyle: 'popover' });
  } catch {
    window.open(safe, '_blank', 'noopener,noreferrer');
  }
}

export function isMobileRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return !window.masterAdmin;
}

export function ensureMobileApi(): void {
  if (typeof window === 'undefined' || window.masterAdmin) {
    return;
  }

  let projects: Project[] = readJson<Project[]>(STORAGE_KEYS.projects, []);
  let settings: StoredSettings = {
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<StoredSettings>>(STORAGE_KEYS.settings, {}),
  };
  let credentials: Record<string, ProjectCredentials> = readJson(STORAGE_KEYS.credentials, {});
  let pinHash: string | null = localStorage.getItem(STORAGE_KEYS.pinHash);
  let locked = Boolean(pinHash && settings.lockOnStartup);
  let uptimeById: Record<string, UptimeResult> = {};

  const lockListeners = new Set<(state: LockState) => void>();
  const uptimeListeners = new Set<(results: Record<string, UptimeResult>) => void>();

  const persistProjects = () => writeJson(STORAGE_KEYS.projects, projects);
  const persistSettings = () => writeJson(STORAGE_KEYS.settings, settings);
  const persistCredentials = () => writeJson(STORAGE_KEYS.credentials, credentials);

  const emitLock = () => {
    const state: LockState = { locked, hasPin: Boolean(pinHash) };
    for (const cb of lockListeners) cb(state);
    return state;
  };

  const emitUptime = () => {
    const copy = { ...uptimeById };
    for (const cb of uptimeListeners) cb(copy);
  };

  const checkOne = async (project: Project): Promise<void> => {
    uptimeById[project.id] = {
      projectId: project.id,
      status: 'checking',
      checkedAt: new Date().toISOString(),
    };
    emitUptime();

    const start = performance.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    try {
      await fetch(project.url, {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller.signal,
      });
      uptimeById[project.id] = {
        projectId: project.id,
        status: 'up',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
        checkedAt: new Date().toISOString(),
      };
    } catch {
      uptimeById[project.id] = {
        projectId: project.id,
        status: 'down',
        checkedAt: new Date().toISOString(),
      };
    } finally {
      window.clearTimeout(timer);
      emitUptime();
    }
  };

  const emptyTabs: TabsSnapshot = {
    tabs: [],
    activeProjectId: null,
    splitProjectId: null,
  };

  const api: MasterAdminApi = {
    projects: {
      list: async () => [...projects],
      create: async (input: ProjectInput) => {
        const created: Project = {
          id: makeId(),
          name: input.name.trim(),
          url: normalizeAdminUrl(input.url),
          category: (input.category ?? '').trim() || 'Genel',
          color: input.color || '#2563eb',
          icon: input.icon || input.name.trim().slice(0, 2).toUpperCase() || 'PR',
          createdAt: new Date().toISOString(),
          pinned: Boolean(input.pinned),
          order: projects.length,
          faviconUrl: null,
          notes: input.notes ?? '',
          extraLinks: input.extraLinks ?? [],
          status: input.status ?? 'active',
          client: input.client ?? {},
          renewals: input.renewals ?? {},
          tasks: input.tasks ?? [],
          logs: input.logs ?? [],
        };
        projects = [...projects, created];
        persistProjects();
        void checkOne(created);
        return created;
      },
      update: async (id: string, input: ProjectInput) => {
        const idx = projects.findIndex((p) => p.id === id);
        if (idx === -1) throw new Error('Proje bulunamadı.');
        const existing = projects[idx];
        const updated: Project = {
          ...existing,
          name: input.name.trim(),
          url: normalizeAdminUrl(input.url),
          category: (input.category ?? existing.category).trim() || 'Genel',
          color: input.color || existing.color,
          icon: input.icon || existing.icon,
          pinned: input.pinned ?? existing.pinned,
          notes: input.notes ?? existing.notes,
          extraLinks: input.extraLinks ?? existing.extraLinks,
          status: input.status ?? existing.status,
          client: input.client ?? existing.client,
          renewals: input.renewals ?? existing.renewals,
          tasks: input.tasks ?? existing.tasks,
          logs: input.logs ?? existing.logs,
        };
        projects = projects.map((p) => (p.id === id ? updated : p));
        persistProjects();
        return updated;
      },
      remove: async (id: string) => {
        projects = projects.filter((p) => p.id !== id);
        persistProjects();
        delete credentials[id];
        persistCredentials();
        delete uptimeById[id];
        emitUptime();
      },
      togglePin: async (id: string) => {
        const target = projects.find((p) => p.id === id);
        if (!target) throw new Error('Proje bulunamadı.');
        const updated: Project = { ...target, pinned: !target.pinned };
        projects = projects.map((p) => (p.id === id ? updated : p));
        persistProjects();
        return updated;
      },
      renameCategory: async (oldName: string, newName: string) => {
        const clean = newName.trim();
        if (!clean) return [...projects];
        projects = projects.map((p) => (p.category === oldName ? { ...p, category: clean } : p));
        persistProjects();
        return [...projects];
      },
      reorder: async (orderedIds: string[], movedId?: string, newCategory?: string) => {
        const byId = new Map(projects.map((p) => [p.id, p]));
        const next: Project[] = [];
        for (const id of orderedIds) {
          const item = byId.get(id);
          if (item) {
            next.push(
              id === movedId && newCategory
                ? { ...item, category: newCategory, order: next.length }
                : { ...item, order: next.length },
            );
            byId.delete(id);
          }
        }
        for (const rest of byId.values()) next.push({ ...rest, order: next.length });
        projects = next;
        persistProjects();
        return [...projects];
      },
      exportToFile: async () => {
        const payload = JSON.stringify({ version: 1, projects }, null, 2);
        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'masteradmin-projeler.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        return { canceled: false, filePath: 'masteradmin-projeler.json' };
      },
      importFromFile: async () =>
        new Promise((resolve, reject) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'application/json,.json';
          input.onchange = async () => {
            const file = input.files?.[0];
            if (!file) {
              resolve({ canceled: true });
              return;
            }
            try {
              const raw = await file.text();
              const parsed = JSON.parse(raw) as { projects?: Project[] } | Project[];
              const incoming = Array.isArray(parsed) ? parsed : parsed?.projects;
              if (!Array.isArray(incoming)) {
                throw new Error('Geçersiz JSON dosyası.');
              }
              const existingUrls = new Set(projects.map((p) => p.url.toLowerCase()));
              let added = 0;
              let skipped = 0;
              for (const item of incoming) {
                if (!item?.name || !item?.url) {
                  skipped++;
                  continue;
                }
                const normalizedUrl = normalizeAdminUrl(item.url);
                if (existingUrls.has(normalizedUrl.toLowerCase())) {
                  skipped++;
                  continue;
                }
                existingUrls.add(normalizedUrl.toLowerCase());
                projects.push({
                  ...item,
                  id: item.id || makeId(),
                  url: normalizedUrl,
                  category: item.category || 'Genel',
                  color: item.color || '#2563eb',
                  icon: item.icon || item.name.slice(0, 2).toUpperCase(),
                  createdAt: item.createdAt ?? new Date().toISOString(),
                  pinned: Boolean(item.pinned),
                  order: item.order ?? projects.length,
                  faviconUrl: item.faviconUrl ?? null,
                  notes: item.notes ?? '',
                  extraLinks: item.extraLinks ?? [],
                  status: item.status ?? 'active',
                  client: item.client ?? {},
                  renewals: item.renewals ?? {},
                  tasks: item.tasks ?? [],
                  logs: item.logs ?? [],
                });
                added++;
              }
              persistProjects();
              void api.uptime.checkAll();
              resolve({ canceled: false, summary: { added, skipped, projects: [...projects] } });
            } catch (err) {
              reject(err);
            }
          };
          input.click();
        }),
      inspectDomain: async (rawUrl: string) => {
        try {
          const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
          const host = parsed.hostname.replace(/^www\./, '');
          const parts = host.split('.');
          const root = parts.length > 2 ? parts.slice(-2).join('.') : host;
          const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(root)}`);
          if (!res.ok) return { host };
          const data = (await res.json().catch(() => null)) as {
            events?: { eventAction?: string; eventDate?: string }[];
          } | null;
          const exp = data?.events?.find((ev) =>
            String(ev?.eventAction || '').toLowerCase().includes('expir'),
          );
          const domainExpiry = exp?.eventDate ? String(exp.eventDate).slice(0, 10) : undefined;
          return { host, domainExpiry };
        } catch {
          return { host: rawUrl };
        }
      },
    },
    tabs: {
      getState: async () => emptyTabs,
      open: async (projectId: string) => {
        const proj = projects.find((p) => p.id === projectId);
        if (proj) {
          await openExternalUrl(proj.url);
        }
        return emptyTabs;
      },
      activate: async () => emptyTabs,
      close: async () => emptyTabs,
      suspend: async () => emptyTabs,
      setSplit: async () => emptyTabs,
      navigate: async () => {},
      captureScreenshot: async () => ({ ok: false }),
      onUpdated: () => () => {},
    },
    view: {
      setBounds: async () => {},
      setOverlayHidden: async () => {},
    },
    shell: {
      openExternal: openExternalUrl,
    },
    settings: {
      get: async () => ({
        hasPin: Boolean(pinHash),
        lockOnStartup: settings.lockOnStartup,
        closeToTray: settings.closeToTray,
        theme: settings.theme,
        language: settings.language,
        notifications: { ...DEFAULT_NOTIFICATIONS, ...(settings.notifications ?? {}) },
        ai: { ...DEFAULT_AI, ...(settings.ai ?? {}) },
      }),
      update: async (patch: SettingsPatch) => {
        if (typeof patch.lockOnStartup === 'boolean') settings.lockOnStartup = patch.lockOnStartup;
        if (typeof patch.closeToTray === 'boolean') settings.closeToTray = patch.closeToTray;
        if (patch.theme) settings.theme = patch.theme;
        if (patch.language) settings.language = patch.language;
        if (patch.notifications && typeof patch.notifications === 'object') {
          settings.notifications = {
            ...DEFAULT_NOTIFICATIONS,
            ...(settings.notifications ?? {}),
            ...patch.notifications,
          };
        }
        if (patch.ai && typeof patch.ai === 'object') {
          settings.ai = {
            ...DEFAULT_AI,
            ...(settings.ai ?? {}),
            ...patch.ai,
          };
        }
        persistSettings();
        return api.settings.get();
      },
      setPin: async (newPin: string, currentPin?: string) => {
        if (!/^\d{4,12}$/.test(newPin)) {
          throw new Error('PIN 4 ile 12 rakam arasında olmalıdır.');
        }
        if (pinHash) {
          const currentHash = await hashPin(currentPin ?? '');
          if (currentHash !== pinHash) {
            throw new Error('Mevcut PIN hatalı.');
          }
        }
        pinHash = await hashPin(newPin);
        localStorage.setItem(STORAGE_KEYS.pinHash, pinHash);
        emitLock();
        return api.settings.get();
      },
      removePin: async (currentPin: string) => {
        if (!pinHash) return api.settings.get();
        const currentHash = await hashPin(currentPin);
        if (currentHash !== pinHash) {
          throw new Error('Mevcut PIN hatalı.');
        }
        pinHash = null;
        locked = false;
        localStorage.removeItem(STORAGE_KEYS.pinHash);
        emitLock();
        return api.settings.get();
      },
    },
    lock: {
      getState: async () => ({ locked, hasPin: Boolean(pinHash) }),
      lock: async () => {
        if (pinHash) locked = true;
        return emitLock();
      },
      unlock: async (pin: string) => {
        if (!pinHash) {
          locked = false;
          return { ok: true, state: emitLock() };
        }
        const h = await hashPin(pin);
        if (h === pinHash) {
          locked = false;
          return { ok: true, state: emitLock() };
        }
        return { ok: false, state: { locked, hasPin: true } };
      },
      onChanged: (listener) => {
        lockListeners.add(listener);
        return () => lockListeners.delete(listener);
      },
    },
    uptime: {
      getAll: async () => ({ ...uptimeById }),
      checkAll: async () => {
        await Promise.all(projects.map((p) => checkOne(p)));
        return { ...uptimeById };
      },
      onUpdated: (listener) => {
        uptimeListeners.add(listener);
        return () => uptimeListeners.delete(listener);
      },
    },
    shortcuts: {
      onAction: () => () => {},
    },
    credentials: {
      get: async (projectId: string) => credentials[projectId] ?? null,
      save: async (projectId: string, creds: ProjectCredentials): Promise<CredentialSummary> => {
        credentials[projectId] = creds;
        persistCredentials();
        return {
          hasCredentials: true,
          username: creds.username,
          autoLogin: creds.autoLogin,
        };
      },
      remove: async (projectId: string) => {
        delete credentials[projectId];
        persistCredentials();
      },
      listSummaries: async () => {
        const out: Record<string, CredentialSummary> = {};
        for (const [id, c] of Object.entries(credentials)) {
          out[id] = { hasCredentials: true, username: c.username, autoLogin: c.autoLogin };
        }
        return out;
      },
      fillNow: async () => false,
    },
    notifications: {
      sendTest: async () => {
        const n = settings.notifications ?? DEFAULT_NOTIFICATIONS;
        const token = (n.telegramBotToken || '').trim();
        const chatId = (n.telegramChatId || '').trim();
        const webhook = (n.webhookUrl || '').trim();
        if (!token && !webhook) {
          return { ok: false, message: 'Telegram Bot Token veya Webhook URL girilmemiş.' };
        }
        const text =
          '✅ MasterProAdmin Mobil Test Bildirimi\nTelegram / Webhook bağlantınız başarıyla doğrulandı.';
        const delivered: string[] = [];
        const errors: string[] = [];
        if (token && chatId) {
          try {
            const res = await fetch(
              `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
              },
            );
            if (!res.ok) {
              const errData = await res.json().catch(() => ({}));
              errors.push(`Telegram: ${errData?.description || res.status}`);
            } else {
              delivered.push('Telegram');
            }
          } catch (err) {
            errors.push(`Telegram: ${err instanceof Error ? err.message : 'bağlantı hatası'}`);
          }
        } else if (token && !chatId) {
          errors.push('Telegram Chat ID eksik.');
        }
        if (webhook) {
          try {
            const res = await fetch(webhook, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                title: 'MasterProAdmin Mobil Test Bildirimi',
                text,
                content: text,
                source: 'MasterProAdmin Mobile',
              }),
            });
            if (!res.ok) errors.push(`Webhook: HTTP ${res.status}`);
            else delivered.push('Webhook');
          } catch (err) {
            errors.push(`Webhook: ${err instanceof Error ? err.message : 'bağlantı hatası'}`);
          }
        }
        if (delivered.length > 0 && errors.length === 0) {
          return { ok: true, message: `Bildirim gönderildi (${delivered.join(' + ')}).` };
        }
        if (delivered.length > 0) {
          return {
            ok: true,
            message: `${delivered.join(' + ')} gönderildi. Hata: ${errors.join('; ')}`,
          };
        }
        return { ok: false, message: errors.join(' | ') || 'Bildirim gönderilemedi.' };
      },
    },
    ai: {
      generateReport: async (payload) => {
        const ai = settings.ai ?? DEFAULT_AI;
        return generateGeminiClientReport(
          ai.geminiApiKey,
          payload.project,
          payload.uptime,
          payload.tone ?? ai.aiTone ?? 'formal',
        );
      },
    },
  };

  window.masterAdmin = api;
}
