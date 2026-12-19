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

  it('supports pinning, category renaming, reordering, notes, extraLinks, and JSON export/import', () => {
    const store = new ProjectStore(filePath);
    const p1 = store.create({
      name: 'Müşteri A',
      url: 'https://a.example.com/admin',
      category: 'Müşteri Projeleri',
      notes: 'Cache temizle',
      extraLinks: [{ id: '1', label: 'Canlı Site', url: 'https://a.example.com' }],
    });
    const p2 = store.create({
      name: 'Kendi Projem',
      url: 'https://b.example.com/admin',
      category: 'Kendi Projelerim',
    });

    const pinned = store.togglePin(p2.id);
    expect(pinned.pinned).toBe(true);

    store.renameCategory('Müşteri Projeleri', 'Aktif Müşteriler');
    expect(store.get(p1.id)?.category).toBe('Aktif Müşteriler');

    store.reorder([p2.id, p1.id]);
    expect(store.list().map((p) => p.id)).toEqual([p2.id, p1.id]);

    store.setFavicon(p1.id, 'https://a.example.com/favicon.ico');
    expect(store.get(p1.id)?.faviconUrl).toBe('https://a.example.com/favicon.ico');

    const exported = store.exportJson();
    const otherFile = join(dir, 'other.json');
    const store2 = new ProjectStore(otherFile);
    const summary = store2.importJson(exported);
    expect(summary.added).toBe(2);
    expect(summary.skipped).toBe(0);
    expect(store2.list()[1].notes).toBe('Cache temizle');
    expect(store2.list()[1].extraLinks).toHaveLength(1);

    // Re-importing same JSON skips duplicates
    const dupSummary = store2.importJson(exported);
    expect(dupSummary.added).toBe(0);
    expect(dupSummary.skipped).toBe(2);
  });
});
