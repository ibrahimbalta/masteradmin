import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Project, ProjectInput } from '../shared/types';

const DEFAULT_COLOR = '#3b82f6';
const DEFAULT_CATEGORY = 'Genel';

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

function validateInput(input: ProjectInput): {
  name: string;
  url: string;
  category: string;
  color: string;
  icon: string;
} {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Proje adı boş olamaz.');
  }

  const url = normalizeAdminUrl(input.url);
  const category = (input.category ?? '').trim() || DEFAULT_CATEGORY;
  const color = (input.color ?? '').trim() || DEFAULT_COLOR;
  const icon = (input.icon ?? '').trim() || name.charAt(0).toUpperCase();

  return { name, url, category, color, icon };
}

export class ProjectStore {
  private projects: Project[] = [];

  constructor(private readonly filePath: string) {
    this.load();
  }

  list(): Project[] {
    return this.projects.map((p) => ({ ...p }));
  }

  get(id: string): Project | undefined {
    const found = this.projects.find((p) => p.id === id);
    return found ? { ...found } : undefined;
  }

  create(input: ProjectInput): Project {
    const normalized = validateInput(input);
    const project: Project = {
      id: randomUUID(),
      ...normalized,
      createdAt: new Date().toISOString(),
    };
    this.projects.push(project);
    this.save();
    return { ...project };
  }

  update(id: string, input: ProjectInput): Project {
    const index = this.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error('Güncellenecek proje bulunamadı.');
    }
    const normalized = validateInput(input);
    const updated: Project = {
      ...this.projects[index],
      ...normalized,
    };
    this.projects[index] = updated;
    this.save();
    return { ...updated };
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
        this.projects = parsed.filter(
          (item): item is Project =>
            typeof item === 'object' &&
            item !== null &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.url === 'string',
        );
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
