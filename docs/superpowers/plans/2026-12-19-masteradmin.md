# MasterAdmin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Windows desktop Electron application (MasterAdmin) that lets the user register multiple projects' admin URLs, open them simultaneously as browser-like tabs with isolated persistent sessions (`persist:project-<id>`), and switch between them instantaneously without losing state.

**Architecture:** Four cleanly separated layers: `src/shared/types.ts` for shared contracts, `src/main/store.ts` for atomic JSON project persistence, `src/main/viewManager.ts` for managing per-project `WebContentsView` instances with isolated sessions and OAuth popup support, and `src/renderer/` (React + TypeScript + Vite) communicating exclusively through a `contextIsolation: true` preload bridge (`src/preload/index.ts`).

**Tech Stack:** Electron, React 19, TypeScript, Vite, esbuild (for main/preload CJS bundles), lucide-react, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-19-masteradmin-design.md`

## Global Constraints

- Platform: Windows Desktop (Electron); Node.js v24 + npm 11 available locally.
- Session isolation: Every project view MUST use `session.fromPartition(\`persist:project-${project.id}\`)`.
- Security: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` on main renderer window; only `http:` and `https:` URLs allowed for projects, popups, and `shell.openExternal`.
- UI language: Turkish labels and error messages.
- Overlay behavior: Native `WebContentsView` MUST be hidden whenever an HTML modal is open and restored when closed.
- Atomic persistence: `projects.json` writes go through temp-file + rename.

---

### Task 1: Project Scaffold, Build Scripts & Shared Types

**Files:**
- Create: `.gitignore`
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `scripts/build-electron.mjs`
- Create: `scripts/dev.mjs`
- Create: `src/shared/types.ts`

**Interfaces:**
- Produces: `Project`, `ProjectInput`, `TabState`, `TabsSnapshot`, `ViewBounds`, `NavAction`, `MasterAdminApi` in `src/shared/types.ts`.

- [ ] **Step 1: Create `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`**

Create `.gitignore`:
```gitignore
node_modules/
dist/
dist-electron/
release/
*.log
```

Create `package.json`:
```json
{
  "name": "masteradmin",
  "version": "1.0.0",
  "private": true,
  "description": "Tek pencereden tum projelerin admin panellerini izole oturumlarla yonetme uygulamasi",
  "main": "dist-electron/main/index.cjs",
  "scripts": {
    "dev": "node scripts/dev.mjs",
    "build:electron": "node scripts/build-electron.mjs",
    "build": "vite build && node scripts/build-electron.mjs",
    "start": "npm run build && electron .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  },
  "dependencies": {
    "lucide-react": "^0.475.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/node": "^22.13.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "electron": "^35.0.0",
    "esbuild": "^0.25.0",
    "typescript": "^5.7.3",
    "vite": "^6.1.0",
    "vitest": "^3.0.5"
  }
}
```

Create `tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["src", "tests"]
}
```

Create `vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
```

Create `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
```

- [ ] **Step 2: Create `scripts/build-electron.mjs` and `scripts/dev.mjs`**

Create `scripts/build-electron.mjs`:
```js
import { build } from 'esbuild';
import { rmSync } from 'node:fs';

rmSync('dist-electron', { recursive: true, force: true });

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  external: ['electron'],
  sourcemap: true,
};

await Promise.all([
  build({
    ...shared,
    entryPoints: ['src/main/index.ts'],
    outfile: 'dist-electron/main/index.cjs',
  }),
  build({
    ...shared,
    entryPoints: ['src/preload/index.ts'],
    outfile: 'dist-electron/preload/index.cjs',
  }),
]);

console.log('Built Electron main and preload bundles.');
```

Create `scripts/dev.mjs`:
```js
import { spawn } from 'node:child_process';
import { createServer } from 'vite';

const isWin = process.platform === 'win32';
const run = (cmd, args, env = {}) =>
  spawn(cmd, args, {
    stdio: 'inherit',
    shell: isWin,
    env: { ...process.env, ...env },
  });

const buildProc = run('node', ['scripts/build-electron.mjs']);
await new Promise((resolve, reject) => {
  buildProc.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`build failed: ${code}`))));
});

const server = await createServer({ configFile: 'vite.config.ts' });
await server.listen();
const address = server.httpServer?.address();
const port = typeof address === 'object' && address ? address.port : 5173;
const devUrl = `http://localhost:${port}`;

const electronProc = run('npx', ['electron', '.'], { VITE_DEV_SERVER_URL: devUrl });
electronProc.on('exit', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
```

- [ ] **Step 3: Create `src/shared/types.ts`**

```ts
export interface Project {
  id: string;
  name: string;
  url: string;
  category: string;
  color: string;
  icon: string;
  createdAt: string;
}

export interface ProjectInput {
  name: string;
  url: string;
  category?: string;
  color?: string;
  icon?: string;
}

export interface TabState {
  projectId: string;
  url: string;
  title: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  loadError: string | null;
}

export interface TabsSnapshot {
  tabs: TabState[];
  activeProjectId: string | null;
}

export interface ViewBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type NavAction = 'back' | 'forward' | 'reload' | 'stop' | 'home';

export interface MasterAdminApi {
  projects: {
    list: () => Promise<Project[]>;
    create: (input: ProjectInput) => Promise<Project>;
    update: (id: string, input: ProjectInput) => Promise<Project>;
    remove: (id: string) => Promise<void>;
  };
  tabs: {
    getState: () => Promise<TabsSnapshot>;
    open: (projectId: string) => Promise<TabsSnapshot>;
    activate: (projectId: string) => Promise<TabsSnapshot>;
    close: (projectId: string) => Promise<TabsSnapshot>;
    navigate: (projectId: string, action: NavAction) => Promise<void>;
    onUpdated: (listener: (snapshot: TabsSnapshot) => void) => () => void;
  };
  view: {
    setBounds: (bounds: ViewBounds) => Promise<void>;
    setOverlayHidden: (hidden: boolean) => Promise<void>;
  };
  shell: {
    openExternal: (url: string) => Promise<void>;
  };
}

declare global {
  interface Window {
    masterAdmin: MasterAdminApi;
  }
}
```

- [ ] **Step 4: Install dependencies and verify typecheck**

Run: `npm install; npm run typecheck`
Expected: `npm install` succeeds and `tsc --noEmit` exits 0.

- [ ] **Step 5: Commit**

```powershell
git add .gitignore package.json package-lock.json tsconfig.json vite.config.ts vitest.config.ts scripts/ src/shared/types.ts
git commit -m "chore: scaffold Electron + Vite + React project and shared types"
```

---

### Task 2: ProjectStore (`src/main/store.ts`)

**Files:**
- Create: `src/main/store.ts`
- Test: `tests/store.test.ts`

**Interfaces:**
- Consumes: `Project`, `ProjectInput` from `../shared/types`
- Produces: `normalizeAdminUrl(raw: string): string`, `ProjectStore` class with `list()`, `get(id)`, `create(input)`, `update(id, input)`, `remove(id)`.

- [ ] **Step 1: Write the failing test in `tests/store.test.ts`**

```ts
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { normalizeAdminUrl, ProjectStore } from '../src/main/store';

describe('normalizeAdminUrl', () => {
  it('accepts valid https and http URLs', () => {
    expect(normalizeAdminUrl('https://panel.example.com/admin')).toBe('https://panel.example.com/admin');
    expect(normalizeAdminUrl('http://localhost:3000/admin')).toBe('http://localhost:3000/admin');
  });

  it('prepends https:// when scheme is omitted', () => {
    expect(normalizeAdminUrl('panel.example.com/admin')).toBe('https://panel.example.com/admin');
  });

  it('rejects non-http(s) protocols and empty strings', () => {
    expect(() => normalizeAdminUrl('')).toThrow();
    expect(() => normalizeAdminUrl('javascript:alert(1)')).toThrow();
    expect(() => normalizeAdminUrl('file:///C:/Windows/win.ini')).toThrow();
  });
});

describe('ProjectStore', () => {
  let dir: string;
  let filePath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'masteradmin-store-'));
    filePath = join(dir, 'projects.json');
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('starts empty when file does not exist', () => {
    const store = new ProjectStore(filePath);
    expect(store.list()).toEqual([]);
  });

  it('creates, updates, persists across reloads, and removes projects', () => {
    const store = new ProjectStore(filePath);
    const created = store.create({
      name: 'E-Ticaret',
      url: 'admin.shop.com',
      category: 'Musteriler',
      color: '#3b82f6',
      icon: '🛒',
    });

    expect(created.id).toBeTruthy();
    expect(created.url).toBe('https://admin.shop.com/');
    expect(store.get(created.id)?.name).toBe('E-Ticaret');

    const updated = store.update(created.id, {
      name: 'E-Ticaret Prod',
      url: 'https://admin.shop.com/dashboard',
      category: 'Musteriler',
      color: '#10b981',
      icon: '🛍️',
    });
    expect(updated.name).toBe('E-Ticaret Prod');
    expect(updated.url).toBe('https://admin.shop.com/dashboard');

    const reloaded = new ProjectStore(filePath);
    expect(reloaded.list()).toHaveLength(1);
    expect(reloaded.list()[0].name).toBe('E-Ticaret Prod');

    reloaded.remove(created.id);
    expect(reloaded.list()).toEqual([]);
  });

  it('throws on empty project name', () => {
    const store = new ProjectStore(filePath);
    expect(() => store.create({ name: '   ', url: 'https://a.com' })).toThrow();
  });

  it('recovers gracefully if JSON file is corrupted', () => {
    writeFileSync(filePath, '{not-valid-json', 'utf8');
    const store = new ProjectStore(filePath);
    expect(store.list()).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/store.test.ts`
Expected: FAIL (cannot find module `../src/main/store`).

- [ ] **Step 3: Implement `src/main/store.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/store.test.ts`
Expected: PASS (6/6 tests).

- [ ] **Step 5: Commit**

```powershell
git add src/main/store.ts tests/store.test.ts
git commit -m "feat: implement ProjectStore with URL validation and atomic JSON persistence"
```

---

### Task 3: ViewManager (`src/main/viewManager.ts`)

**Files:**
- Create: `src/main/viewManager.ts`
- Test: `tests/viewManager.test.ts`

**Interfaces:**
- Consumes: `Project`, `TabState`, `TabsSnapshot`, `ViewBounds`, `NavAction` from `../shared/types`
- Produces: `ManagedView`, `ViewHost`, `ViewManager` class (`getSnapshot()`, `openTab(project)`, `activateTab(projectId)`, `closeTab(projectId)`, `navigate(projectId, action)`, `setBounds(bounds)`, `setOverlayHidden(hidden)`, `destroyAll()`).

- [ ] **Step 1: Write the failing test in `tests/viewManager.test.ts`**

```ts
import { describe, expect, it, vi } from 'vitest';
import type { Project, TabsSnapshot, ViewBounds } from '../src/shared/types';
import { ViewManager, type ManagedView, type ViewHost } from '../src/main/viewManager';

function makeProject(id: string, url = `https://${id}.example.com/admin`): Project {
  return {
    id,
    name: `Proje ${id}`,
    url,
    category: 'Genel',
    color: '#3b82f6',
    icon: 'P',
    createdAt: '2026-12-19T00:00:00.000Z',
  };
}

function createFakeHost() {
  const views = new Map<string, ManagedView & {
    partition: string;
    visible: boolean;
    bounds: ViewBounds;
    loadedUrls: string[];
    destroyed: boolean;
    listeners: Record<string, ((...args: unknown[]) => void)[]>;
  }>();

  const host: ViewHost = {
    createView(partition: string) {
      const listeners: Record<string, ((...args: unknown[]) => void)[]> = {};
      const view = {
        partition,
        visible: true,
        bounds: { x: 0, y: 0, width: 0, height: 0 },
        loadedUrls: [] as string[],
        destroyed: false,
        listeners,
        loadURL: vi.fn((url: string) => {
          view.loadedUrls.push(url);
        }),
        setBounds: vi.fn((b: ViewBounds) => {
          view.bounds = b;
        }),
        setVisible: vi.fn((v: boolean) => {
          view.visible = v;
        }),
        goBack: vi.fn(),
        goForward: vi.fn(),
        reload: vi.fn(),
        stop: vi.fn(),
        canGoBack: vi.fn(() => false),
        canGoForward: vi.fn(() => false),
        getURL: vi.fn(() => view.loadedUrls.at(-1) ?? ''),
        getTitle: vi.fn(() => ''),
        on(event: string, cb: (...args: unknown[]) => void) {
          listeners[event] ??= [];
          listeners[event].push(cb);
        },
        destroy: vi.fn(() => {
          view.destroyed = true;
        }),
      };
      views.set(partition, view);
      return view;
    },
    attachView: vi.fn(),
    detachView: vi.fn(),
  };

  return { host, views };
}

describe('ViewManager', () => {
  it('opens projects in isolated persistent partitions and switches without reloading', () => {
    const { host, views } = createFakeHost();
    const updates: TabsSnapshot[] = [];
    const manager = new ViewManager(host, (snap) => updates.push(snap));
    manager.setBounds({ x: 240, y: 84, width: 1000, height: 700 });

    const p1 = makeProject('p1');
    const p2 = makeProject('p2');

    manager.openTab(p1);
    manager.openTab(p2);

    expect(views.has('persist:project-p1')).toBe(true);
    expect(views.has('persist:project-p2')).toBe(true);
    expect(views.get('persist:project-p1')?.visible).toBe(false);
    expect(views.get('persist:project-p2')?.visible).toBe(true);
    expect(views.get('persist:project-p2')?.bounds).toEqual({ x: 240, y: 84, width: 1000, height: 700 });

    // Switching back to p1 does not reload p1
    manager.openTab(p1);
    expect(views.get('persist:project-p1')?.loadURL).toHaveBeenCalledTimes(1);
    expect(views.get('persist:project-p1')?.visible).toBe(true);
    expect(views.get('persist:project-p2')?.visible).toBe(false);
    expect(manager.getSnapshot().activeProjectId).toBe('p1');
    expect(updates.length).toBeGreaterThan(0);
  });

  it('activates adjacent tab when closing the active tab', () => {
    const { host, views } = createFakeHost();
    const manager = new ViewManager(host, () => {});
    const p1 = makeProject('p1');
    const p2 = makeProject('p2');

    manager.openTab(p1);
    manager.openTab(p2);
    manager.closeTab('p2');

    expect(views.get('persist:project-p2')?.destroyed).toBe(true);
    expect(manager.getSnapshot().activeProjectId).toBe('p1');
    expect(views.get('persist:project-p1')?.visible).toBe(true);

    manager.closeTab('p1');
    expect(manager.getSnapshot().activeProjectId).toBeNull();
    expect(manager.getSnapshot().tabs).toEqual([]);
  });

  it('hides active view while overlay modal is open and restores it afterward', () => {
    const { host, views } = createFakeHost();
    const manager = new ViewManager(host, () => {});
    const p1 = makeProject('p1');
    manager.openTab(p1);

    manager.setOverlayHidden(true);
    expect(views.get('persist:project-p1')?.visible).toBe(false);

    manager.setOverlayHidden(false);
    expect(views.get('persist:project-p1')?.visible).toBe(true);
  });

  it('navigates home back to saved project URL', () => {
    const { host, views } = createFakeHost();
    const manager = new ViewManager(host, () => {});
    const p1 = makeProject('p1', 'https://p1.example.com/admin');
    manager.openTab(p1);

    manager.navigate('p1', 'home');
    expect(views.get('persist:project-p1')?.loadURL).toHaveBeenLastCalledWith('https://p1.example.com/admin');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/viewManager.test.ts`
Expected: FAIL (cannot find module `../src/main/viewManager`).

- [ ] **Step 3: Implement `src/main/viewManager.ts`**

```ts
import type { NavAction, Project, TabsSnapshot, TabState, ViewBounds } from '../shared/types';

export interface ManagedView {
  loadURL(url: string): void;
  setBounds(bounds: ViewBounds): void;
  setVisible(visible: boolean): void;
  goBack(): void;
  goForward(): void;
  reload(): void;
  stop(): void;
  canGoBack(): boolean;
  canGoForward(): boolean;
  getURL(): string;
  getTitle(): string;
  on(
    event: 'did-start-loading' | 'did-stop-loading' | 'did-navigate' | 'did-navigate-in-page' | 'page-title-updated' | 'did-fail-load',
    listener: (...args: unknown[]) => void,
  ): void;
  destroy(): void;
}

export interface ViewHost {
  createView(partition: string): ManagedView;
  attachView(view: ManagedView): void;
  detachView(view: ManagedView): void;
}

interface TabEntry {
  project: Project;
  view: ManagedView;
  state: TabState;
}

function clampBounds(bounds: ViewBounds): ViewBounds {
  return {
    x: Math.max(0, Math.round(bounds.x)),
    y: Math.max(0, Math.round(bounds.y)),
    width: Math.max(0, Math.round(bounds.width)),
    height: Math.max(0, Math.round(bounds.height)),
  };
}

export class ViewManager {
  private readonly entries = new Map<string, TabEntry>();
  private readonly order: string[] = [];
  private activeProjectId: string | null = null;
  private bounds: ViewBounds = { x: 240, y: 84, width: 800, height: 600 };
  private overlayHidden = false;

  constructor(
    private readonly host: ViewHost,
    private readonly onChange: (snapshot: TabsSnapshot) => void,
  ) {}

  getSnapshot(): TabsSnapshot {
    return {
      activeProjectId: this.activeProjectId,
      tabs: this.order
        .map((id) => this.entries.get(id)?.state)
        .filter((s): s is TabState => Boolean(s))
        .map((s) => ({ ...s })),
    };
  }

  openTab(project: Project): TabsSnapshot {
    const existing = this.entries.get(project.id);
    if (existing) {
      existing.project = project;
      return this.activateTab(project.id);
    }

    const partition = `persist:project-${project.id}`;
    const view = this.host.createView(partition);
    this.host.attachView(view);

    const entry: TabEntry = {
      project,
      view,
      state: {
        projectId: project.id,
        url: project.url,
        title: project.name,
        isLoading: true,
        canGoBack: false,
        canGoForward: false,
        loadError: null,
      },
    };

    this.bindViewEvents(entry);
    this.entries.set(project.id, entry);
    this.order.push(project.id);
    this.activeProjectId = project.id;

    this.syncVisibilityAndBounds();
    view.loadURL(project.url);
    this.emit();
    return this.getSnapshot();
  }

  activateTab(projectId: string): TabsSnapshot {
    if (!this.entries.has(projectId)) {
      return this.getSnapshot();
    }
    this.activeProjectId = projectId;
    this.syncVisibilityAndBounds();
    this.emit();
    return this.getSnapshot();
  }

  closeTab(projectId: string): TabsSnapshot {
    const entry = this.entries.get(projectId);
    if (!entry) {
      return this.getSnapshot();
    }

    const idx = this.order.indexOf(projectId);
    this.order.splice(idx, 1);
    this.entries.delete(projectId);
    this.host.detachView(entry.view);
    entry.view.destroy();

    if (this.activeProjectId === projectId) {
      const nextId = this.order[idx] ?? this.order[idx - 1] ?? null;
      this.activeProjectId = nextId;
    }

    this.syncVisibilityAndBounds();
    this.emit();
    return this.getSnapshot();
  }

  updateProjectMeta(project: Project): void {
    const entry = this.entries.get(project.id);
    if (entry) {
      entry.project = project;
      this.emit();
    }
  }

  navigate(projectId: string, action: NavAction): void {
    const entry = this.entries.get(projectId);
    if (!entry) return;

    switch (action) {
      case 'back':
        if (entry.view.canGoBack()) entry.view.goBack();
        break;
      case 'forward':
        if (entry.view.canGoForward()) entry.view.goForward();
        break;
      case 'reload':
        entry.state.loadError = null;
        entry.view.reload();
        this.emit();
        break;
      case 'stop':
        entry.view.stop();
        break;
      case 'home':
        entry.state.loadError = null;
        entry.view.loadURL(entry.project.url);
        this.emit();
        break;
    }
  }

  setBounds(bounds: ViewBounds): void {
    this.bounds = clampBounds(bounds);
    this.syncVisibilityAndBounds();
  }

  setOverlayHidden(hidden: boolean): void {
    this.overlayHidden = hidden;
    this.syncVisibilityAndBounds();
  }

  destroyAll(): void {
    for (const id of [...this.order]) {
      this.closeTab(id);
    }
  }

  private bindViewEvents(entry: TabEntry): void {
    const syncNav = () => {
      entry.state.url = entry.view.getURL() || entry.state.url;
      entry.state.canGoBack = entry.view.canGoBack();
      entry.state.canGoForward = entry.view.canGoForward();
      const title = entry.view.getTitle();
      if (title) entry.state.title = title;
      this.emit();
    };

    entry.view.on('did-start-loading', () => {
      entry.state.isLoading = true;
      entry.state.loadError = null;
      this.emit();
    });

    entry.view.on('did-stop-loading', () => {
      entry.state.isLoading = false;
      syncNav();
    });

    entry.view.on('did-navigate', syncNav);
    entry.view.on('did-navigate-in-page', syncNav);
    entry.view.on('page-title-updated', syncNav);

    entry.view.on('did-fail-load', (_event, errorCode, errorDescription, _validatedURL, isMainFrame) => {
      if (errorCode === -3 || isMainFrame === false) {
        return;
      }
      entry.state.isLoading = false;
      entry.state.loadError = typeof errorDescription === 'string' && errorDescription
        ? errorDescription
        : 'Sayfa yüklenemedi.';
      this.emit();
    });
  }

  private syncVisibilityAndBounds(): void {
    for (const [id, entry] of this.entries) {
      const shouldShow = !this.overlayHidden && id === this.activeProjectId && this.bounds.width > 0 && this.bounds.height > 0;
      if (shouldShow) {
        entry.view.setBounds(this.bounds);
      }
      entry.view.setVisible(shouldShow);
    }
  }

  private emit(): void {
    this.onChange(this.getSnapshot());
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/viewManager.test.ts`
Expected: PASS (4/4 tests).

- [ ] **Step 5: Commit**

```powershell
git add src/main/viewManager.ts tests/viewManager.test.ts
git commit -m "feat: implement ViewManager with isolated sessions and tab lifecycle"
```

---

### Task 4: Electron Main Process, IPC & Preload Bridge

**Files:**
- Create: `src/main/electronViewHost.ts`
- Create: `src/main/ipc.ts`
- Create: `src/main/index.ts`
- Create: `src/preload/index.ts`

**Interfaces:**
- Consumes: `ProjectStore`, `ViewManager`, `ManagedView`, `ViewHost`, shared types
- Produces: `window.masterAdmin` preload bridge and Electron desktop entry point.

- [ ] **Step 1: Create `src/main/electronViewHost.ts`**

Wraps Electron's `WebContentsView` and `session.fromPartition`, plus safe same-partition OAuth popup handling.

- [ ] **Step 2: Create `src/main/ipc.ts`**

Registers IPC handlers (`projects:*`, `tabs:*`, `view:*`, `shell:openExternal`), validating external URLs (`http:`/`https:`), closing tabs and clearing session storage on project deletion.

- [ ] **Step 3: Create `src/main/index.ts` and `src/preload/index.ts`**

Creates the `BrowserWindow` (1360x860, dark background `#0f172a`, `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`), loads `VITE_DEV_SERVER_URL` in dev or `dist/index.html` in prod, wires `ProjectStore` + `ViewManager` + IPC.

- [ ] **Step 4: Verify typecheck and Electron bundle build**

Run: `npm run typecheck; npm run build:electron`
Expected: Both exit 0 and produce `dist-electron/main/index.cjs` and `dist-electron/preload/index.cjs`.

- [ ] **Step 5: Commit**

```powershell
git add src/main/electronViewHost.ts src/main/ipc.ts src/main/index.ts src/preload/index.ts
git commit -m "feat: wire Electron main process, WebContentsView host, IPC, and preload"
```

---

### Task 5: React UI (Sidebar, TabBar, Toolbar, ProjectModal, ErrorBanner, App)

**Files:**
- Create: `index.html`
- Create: `src/renderer/main.tsx`
- Create: `src/renderer/styles.css`
- Create: `src/renderer/components/Sidebar.tsx`
- Create: `src/renderer/components/TabBar.tsx`
- Create: `src/renderer/components/Toolbar.tsx`
- Create: `src/renderer/components/ProjectModal.tsx`
- Create: `src/renderer/components/ErrorBanner.tsx`
- Create: `src/renderer/App.tsx`

- [ ] **Step 1: Create `index.html`, `src/renderer/main.tsx`, and `src/renderer/styles.css`**

Clean modern dark UI (`#0b1120` shell, `#111827` sidebar/bar, `#1e293b` active tab, crisp 1px borders, responsive flex layout).

- [ ] **Step 2: Create `Sidebar.tsx`, `TabBar.tsx`, `Toolbar.tsx`, `ProjectModal.tsx`, `ErrorBanner.tsx`**

All labels in Turkish:
- Sidebar: `+ Proje Ekle`, search (`Proje ara...`), collapsible category groups, open/closed dot indicator, edit & delete buttons.
- TabBar: open project tabs with project color/icon, loading spinner, close (`×`) button, sidebar toggle button.
- Toolbar: Back, Forward, Reload/Stop, Home (saved admin URL), read-only current URL, Open in External Browser (`↗`).
- ProjectModal: Add/Edit form with `Proje Adı`, `Admin URL`, `Kategori`, `İkon`, `Renk` palette, and inline error display.
- ErrorBanner: Shown when `activeTab.loadError` is set, with "Tekrar Dene" button.

- [ ] **Step 3: Create `src/renderer/App.tsx`**

Loads initial projects and tabs snapshot, subscribes to `tabs.onUpdated`, attaches `ResizeObserver` to the viewport container to send exact `ViewBounds` (`getBoundingClientRect()`) to main, and toggles `view.setOverlayHidden(true/false)` whenever `ProjectModal` or delete confirmation is open.

- [ ] **Step 4: Run typecheck, unit tests, and full production build**

Run: `npm run typecheck; npm test; npm run build`
Expected: All pass with 0 errors.

- [ ] **Step 5: Commit**

```powershell
git add index.html src/renderer/
git commit -m "feat: build React UI with sidebar, tabs, toolbar, and project modal"
```

---

### Task 6: Final Verification & Live Smoke Test

- [ ] **Step 1: Run full verification suite**

Run: `npm run typecheck; npm test; npm run build`
Expected: Typecheck clean, all unit tests pass, Vite + Electron bundles build cleanly.

- [ ] **Step 2: Smoke-test Electron launch**

Start Electron briefly to confirm the window initializes cleanly without main-process runtime errors.
