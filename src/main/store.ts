import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type {
  Project,
  ProjectClient,
  ProjectExtraLink,
  ProjectInput,
  ProjectLogEntry,
  ProjectRenewal,
  ProjectStatus,
  ProjectTask,
} from '../shared/types';

const DEFAULT_COLOR = '#3b82f6';
const DEFAULT_CATEGORY = 'Genel';
const VALID_STATUSES: ProjectStatus[] = ['active', 'development', 'maintenance', 'paused', 'completed'];

export function normalizeAdminUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Admin URL boş olamaz.');
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('Geçerli bir URL girin (ör. https://site.com/admin).');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Yalnızca http:// veya https:// adresleri desteklenir.');
  }

  return parsed.toString();
}

function normalizeExtraLinks(links?: ProjectExtraLink[]): ProjectExtraLink[] {
  if (!Array.isArray(links)) return [];
  const result: ProjectExtraLink[] = [];
  for (const link of links) {
    if (!link || typeof link.label !== 'string' || typeof link.url !== 'string') continue;
    const label = link.label.trim();
    const rawUrl = link.url.trim();
    if (!label || !rawUrl) continue;
    result.push({
      id: typeof link.id === 'string' && link.id ? link.id : randomUUID(),
      label,
      url: normalizeAdminUrl(rawUrl),
    });
  }
  return result;
}

function normalizeTasks(tasks?: ProjectTask[]): ProjectTask[] {
  if (!Array.isArray(tasks)) return [];
  return tasks
    .filter((t) => t && typeof t.text === 'string' && t.text.trim())
    .map((t) => ({
      id: typeof t.id === 'string' && t.id ? t.id : randomUUID(),
      text: t.text.trim(),
      done: Boolean(t.done),
      createdAt: typeof t.createdAt === 'string' && t.createdAt ? t.createdAt : new Date().toISOString(),
    }));
}

function normalizeLogs(logs?: ProjectLogEntry[]): ProjectLogEntry[] {
  if (!Array.isArray(logs)) return [];
  return logs
    .filter((l) => l && typeof l.text === 'string' && l.text.trim())
    .map((l) => ({
      id: typeof l.id === 'string' && l.id ? l.id : randomUUID(),
      date: typeof l.date === 'string' && l.date ? l.date : new Date().toISOString(),
      text: l.text.trim(),
    }));
}

function normalizeClient(client?: ProjectClient): ProjectClient {
  if (!client || typeof client !== 'object') return {};
  return {
    name: typeof client.name === 'string' ? client.name.trim() : undefined,
    phone: typeof client.phone === 'string' ? client.phone.trim() : undefined,
    email: typeof client.email === 'string' ? client.email.trim() : undefined,
  };
}

function normalizeRenewals(renewals?: ProjectRenewal): ProjectRenewal {
  if (!renewals || typeof renewals !== 'object') return {};
  const feeNum =
    typeof renewals.monthlyFee === 'number' && Number.isFinite(renewals.monthlyFee) && renewals.monthlyFee >= 0
      ? Math.round(renewals.monthlyFee * 100) / 100
      : undefined;
  return {
    domainExpiry: typeof renewals.domainExpiry === 'string' ? renewals.domainExpiry.trim() : undefined,
    hostingExpiry: typeof renewals.hostingExpiry === 'string' ? renewals.hostingExpiry.trim() : undefined,
    sslExpiry: typeof renewals.sslExpiry === 'string' ? renewals.sslExpiry.trim() : undefined,
    paymentDue: typeof renewals.paymentDue === 'string' ? renewals.paymentDue.trim() : undefined,
    monthlyFee: feeNum,
    feeNote: typeof renewals.feeNote === 'string' ? renewals.feeNote.trim() : undefined,
  };
}

function cloneProject(p: Project): Project {
  return {
    ...p,
    extraLinks: p.extraLinks.map((l) => ({ ...l })),
    client: { ...p.client },
    renewals: { ...p.renewals },
    tasks: p.tasks.map((t) => ({ ...t })),
    logs: p.logs.map((l) => ({ ...l })),
  };
}

function normalizeProxyUrl(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed) ? trimmed : `http://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('Geçerli bir Proxy adresi girin (ör. http://kullanici:sifre@ip:port veya socks5://ip:port).');
  }
  if (!['http:', 'https:', 'socks4:', 'socks5:'].includes(parsed.protocol)) {
    throw new Error('Proxy protokolü http://, https://, socks4:// veya socks5:// olmalıdır.');
  }
  return candidate;
}

function validateInput(input: ProjectInput, existing?: Project) {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Proje adı boş olamaz.');
  }

  const url = normalizeAdminUrl(input.url);
  const category = (input.category ?? existing?.category ?? '').trim() || DEFAULT_CATEGORY;
  const color = (input.color ?? existing?.color ?? '').trim() || DEFAULT_COLOR;
  const icon = (input.icon ?? existing?.icon ?? '').trim() || name.charAt(0).toUpperCase();
  const pinned = typeof input.pinned === 'boolean' ? input.pinned : (existing?.pinned ?? false);
  const notes = typeof input.notes === 'string' ? input.notes : (existing?.notes ?? '');
  const extraLinks =
    input.extraLinks !== undefined
      ? normalizeExtraLinks(input.extraLinks)
      : (existing?.extraLinks ?? []);
  const status: ProjectStatus =
    input.status && VALID_STATUSES.includes(input.status)
      ? input.status
      : (existing?.status ?? 'active');
  const client =
    input.client !== undefined ? normalizeClient(input.client) : (existing?.client ?? {});
  const renewals =
    input.renewals !== undefined ? normalizeRenewals(input.renewals) : (existing?.renewals ?? {});
  const tasks =
    input.tasks !== undefined ? normalizeTasks(input.tasks) : (existing?.tasks ?? []);
  const logs =
    input.logs !== undefined ? normalizeLogs(input.logs) : (existing?.logs ?? []);
  const proxyUrl =
    input.proxyUrl !== undefined ? normalizeProxyUrl(input.proxyUrl) : existing?.proxyUrl;

  return { name, url, category, color, icon, pinned, notes, extraLinks, status, client, renewals, tasks, logs, proxyUrl };
}

function hydrateProject(raw: Record<string, unknown>, index: number): Project | null {
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string' || typeof raw.url !== 'string') {
    return null;
  }

  let extraLinks: ProjectExtraLink[] = [];
  if (Array.isArray(raw.extraLinks)) {
    extraLinks = raw.extraLinks
      .filter(
        (l): l is ProjectExtraLink =>
          typeof l === 'object' &&
          l !== null &&
          typeof (l as ProjectExtraLink).label === 'string' &&
          typeof (l as ProjectExtraLink).url === 'string',
      )
      .map((l) => ({
        id: typeof l.id === 'string' && l.id ? l.id : randomUUID(),
        label: l.label,
        url: l.url,
      }));
  }

  const status = VALID_STATUSES.includes(raw.status as ProjectStatus)
    ? (raw.status as ProjectStatus)
    : 'active';

  return {
    id: raw.id,
    name: raw.name,
    url: raw.url,
    category: typeof raw.category === 'string' && raw.category.trim() ? raw.category : DEFAULT_CATEGORY,
    color: typeof raw.color === 'string' && raw.color.trim() ? raw.color : DEFAULT_COLOR,
    icon: typeof raw.icon === 'string' && raw.icon.trim() ? raw.icon : raw.name.charAt(0).toUpperCase(),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    pinned: Boolean(raw.pinned),
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : index,
    faviconUrl: typeof raw.faviconUrl === 'string' ? raw.faviconUrl : null,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    extraLinks,
    status,
    client: normalizeClient(raw.client as ProjectClient | undefined),
    renewals: normalizeRenewals(raw.renewals as ProjectRenewal | undefined),
    tasks: normalizeTasks(raw.tasks as ProjectTask[] | undefined),
    logs: normalizeLogs(raw.logs as ProjectLogEntry[] | undefined),
    proxyUrl: typeof raw.proxyUrl === 'string' && raw.proxyUrl.trim() ? raw.proxyUrl.trim() : undefined,
  };
}

export class ProjectStore {
  private projects: Project[] = [];

  constructor(private readonly filePath: string) {
    this.load();
  }

  list(): Project[] {
    return [...this.projects].sort((a, b) => a.order - b.order).map(cloneProject);
  }

  get(id: string): Project | undefined {
    const found = this.projects.find((p) => p.id === id);
    return found ? cloneProject(found) : undefined;
  }

  create(input: ProjectInput): Project {
    const normalized = validateInput(input);
    const maxOrder = this.projects.reduce((max, p) => Math.max(max, p.order), -1);
    const project: Project = {
      id: randomUUID(),
      ...normalized,
      createdAt: new Date().toISOString(),
      order: maxOrder + 1,
      faviconUrl: null,
    };
    this.projects.push(project);
    this.save();
    return cloneProject(project);
  }

  update(id: string, input: ProjectInput): Project {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error('Güncellenecek proje bulunamadı.');
    }
    const existing = this.projects[index];
    const normalized = validateInput(input, existing);
    const updated: Project = {
      ...existing,
      ...normalized,
    };
    this.projects[index] = updated;
    this.save();
    return cloneProject(updated);
  }

  setFavicon(id: string, faviconUrl: string | null): Project | undefined {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) return undefined;
    if (this.projects[index].faviconUrl === faviconUrl) {
      return this.get(id);
    }
    this.projects[index] = { ...this.projects[index], faviconUrl };
    this.save();
    return this.get(id);
  }

  togglePin(id: string): Project {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error('Proje bulunamadı.');
    }
    this.projects[index] = {
      ...this.projects[index],
      pinned: !this.projects[index].pinned,
    };
    this.save();
    return this.get(id)!;
  }

  renameCategory(oldName: string, newName: string): Project[] {
    const target = oldName.trim();
    const next = newName.trim();
    if (!next) {
      throw new Error('Grup adı boş olamaz.');
    }
    for (const p of this.projects) {
      if (p.category === target) {
        p.category = next;
      }
    }
    this.save();
    return this.list();
  }

  reorder(orderedIds: string[], movedId?: string, newCategory?: string): Project[] {
    if (movedId && newCategory && newCategory.trim()) {
      const target = this.projects.find((p) => p.id === movedId);
      if (target) {
        target.category = newCategory.trim();
      }
    }

    const rank = new Map<string, number>();
    orderedIds.forEach((id, idx) => rank.set(id, idx));

    let fallback = orderedIds.length;
    for (const p of this.projects) {
      const nextOrder = rank.get(p.id);
      p.order = nextOrder !== undefined ? nextOrder : fallback++;
    }
    this.projects.sort((a, b) => a.order - b.order);
    this.projects.forEach((p, idx) => {
      p.order = idx;
    });
    this.save();
    return this.list();
  }

  exportJson(): string {
    return JSON.stringify(
      {
        version: 3,
        exportedAt: new Date().toISOString(),
        projects: this.list().map(
          ({ name, url, category, color, icon, pinned, notes, extraLinks, status, client, renewals, tasks, logs }) => ({
            name,
            url,
            category,
            color,
            icon,
            pinned,
            notes,
            extraLinks,
            status,
            client,
            renewals,
            tasks,
            logs,
          }),
        ),
      },
      null,
      2,
    );
  }

  importJson(rawJson: string): { added: number; skipped: number; projects: Project[] } {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('Geçersiz JSON dosyası.');
    }

    const items = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { projects?: unknown }).projects)
        ? (parsed as { projects: unknown[] }).projects
        : null;

    if (!items) {
      throw new Error('JSON dosyasında proje listesi bulunamadı.');
    }

    const existingUrls = new Set(this.projects.map((p) => p.url.toLowerCase()));
    let added = 0;
    let skipped = 0;

    for (const item of items) {
      if (typeof item !== 'object' || item === null) {
        skipped++;
        continue;
      }
      const candidate = item as ProjectInput;
      if (typeof candidate.name !== 'string' || typeof candidate.url !== 'string') {
        skipped++;
        continue;
      }
      try {
        const normalizedUrl = normalizeAdminUrl(candidate.url);
        if (existingUrls.has(normalizedUrl.toLowerCase())) {
          skipped++;
          continue;
        }
        this.create(candidate);
        existingUrls.add(normalizedUrl.toLowerCase());
        added++;
      } catch {
        skipped++;
      }
    }

    return { added, skipped, projects: this.list() };
  }

  remove(id: string): void {
    this.projects = this.projects.filter((p) => p.id !== id);
    this.save();
  }

  private load(): void {
    if (!existsSync(this.filePath)) {
      this.projects = [];
      return;
    }
    try {
      const raw = readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.projects = parsed
          .map((item, idx) =>
            typeof item === 'object' && item !== null
              ? hydrateProject(item as Record<string, unknown>, idx)
              : null,
          )
          .filter((p): p is Project => p !== null);
      } else {
        this.projects = [];
      }
    } catch {
      this.projects = [];
    }
  }

  private save(): void {
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${this.filePath}.tmp`;
    writeFileSync(tmpPath, JSON.stringify(this.projects, null, 2), 'utf8');
    renameSync(tmpPath, this.filePath);
  }
}
