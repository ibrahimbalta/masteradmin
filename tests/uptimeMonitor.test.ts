import { describe, expect, it, vi } from 'vitest';
import type { Project } from '../src/shared/types';
import { UptimeMonitor } from '../src/main/uptimeMonitor';

function makeProject(id: string, url: string): Project {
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

describe('UptimeMonitor', () => {
  it('marks <500 responses (including 401 admin login pages) as up and 5xx/network errors as down', async () => {
    const projects = [
      makeProject('a', 'https://a.example.com/admin'),
      makeProject('b', 'https://b.example.com/admin'),
      makeProject('c', 'https://c.example.com/admin'),
    ];

    const fakeFetch = vi.fn(async (url: string) => {
      if (url.includes('a.example.com')) return { status: 401 };
      if (url.includes('b.example.com')) return { status: 503 };
      throw new Error('ECONNREFUSED');
    });

    const monitor = new UptimeMonitor(() => projects, () => {}, fakeFetch, 1000);
    const res = await monitor.checkAll();

    expect(res.a.status).toBe('up');
    expect(res.a.statusCode).toBe(401);
    expect(res.b.status).toBe('down');
    expect(res.b.statusCode).toBe(503);
    expect(res.c.status).toBe('down');
  });

  it('falls back to GET when HEAD returns 405', async () => {
    const projects = [makeProject('a', 'https://a.example.com/admin')];
    const fakeFetch = vi.fn(async (_url: string, init?: { method?: string }) => {
      if (init?.method === 'HEAD') return { status: 405 };
      return { status: 200 };
    });

    const monitor = new UptimeMonitor(() => projects, () => {}, fakeFetch, 1000);
    const res = await monitor.checkAll();

    expect(fakeFetch).toHaveBeenCalledTimes(2);
    expect(res.a.status).toBe('up');
    expect(res.a.statusCode).toBe(200);
  });
});
