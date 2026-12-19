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
