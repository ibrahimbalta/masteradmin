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
    pinned: false,
    order: 0,
    faviconUrl: null,
    notes: '',
    extraLinks: [],
    status: 'active',
    client: {},
    renewals: {},
    tasks: [],
    logs: [],
  };
}

function createFakeHost() {
  const views = new Map<
    string,
    ManagedView & {
      partition: string;
      visible: boolean;
      bounds: ViewBounds;
      loadedUrls: string[];
      destroyed: boolean;
      listeners: Record<string, ((...args: unknown[]) => void)[]>;
    }
  >();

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

  it('suspends a tab to free memory and wakes it cleanly on activation', () => {
    const { host, views } = createFakeHost();
    const manager = new ViewManager(host, () => {});
    const p1 = makeProject('p1');
    const p2 = makeProject('p2');

    manager.openTab(p1);
    manager.openTab(p2);
    const oldView = views.get('persist:project-p1');

    manager.suspendTab('p1');
    expect(oldView?.destroyed).toBe(true);
    expect(manager.getSnapshot().tabs.find((t) => t.projectId === 'p1')?.suspended).toBe(true);

    manager.activateTab('p1');
    expect(manager.getSnapshot().tabs.find((t) => t.projectId === 'p1')?.suspended).toBe(false);
    expect(views.get('persist:project-p1')).not.toBe(oldView);
    expect(views.get('persist:project-p1')?.visible).toBe(true);
  });

  it('splits viewport 50/50 when splitProjectId is set', () => {
    const { host, views } = createFakeHost();
    const manager = new ViewManager(host, () => {});
    manager.setBounds({ x: 200, y: 80, width: 1004, height: 600 });

    const p1 = makeProject('p1');
    const p2 = makeProject('p2');
    manager.openTab(p1);
    manager.openTab(p2);

    manager.setSplitTab('p1');
    expect(manager.getSnapshot().splitProjectId).toBe('p1');
    expect(views.get('persist:project-p2')?.visible).toBe(true);
    expect(views.get('persist:project-p1')?.visible).toBe(true);
    expect(views.get('persist:project-p2')?.bounds).toEqual({ x: 200, y: 80, width: 500, height: 600 });
    expect(views.get('persist:project-p1')?.bounds).toEqual({ x: 704, y: 80, width: 500, height: 600 });

    manager.setSplitTab(null);
    expect(views.get('persist:project-p2')?.bounds).toEqual({ x: 200, y: 80, width: 1004, height: 600 });
    expect(views.get('persist:project-p1')?.visible).toBe(false);
  });
});
