import { describe, expect, it } from 'vitest';
import type { Project } from '../src/shared/types';
import { daysUntil, getDashboardStats, getUpcomingRenewals } from '../src/shared/tracking';

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    name: 'Test Site',
    url: 'https://test.com/admin',
    category: 'Müşteri Projeleri',
    color: '#3b82f6',
    icon: 'T',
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
    ...overrides,
  };
}

describe('tracking helpers', () => {
  const now = new Date('2026-12-19T12:00:00Z');

  it('computes daysUntil accurately', () => {
    expect(daysUntil('2026-12-19', now)).toBe(0);
    expect(daysUntil('2026-12-24', now)).toBe(5);
    expect(daysUntil('2026-12-15', now)).toBe(-4);
    expect(daysUntil('', now)).toBeNull();
  });

  it('sorts upcoming renewals and classifies expired, urgent, and soon severities', () => {
    const projects = [
      makeProject({
        id: 'p1',
        name: 'Site A',
        renewals: { domainExpiry: '2026-12-15', hostingExpiry: '2027-06-01' },
      }),
      makeProject({
        id: 'p2',
        name: 'Site B',
        renewals: { hostingExpiry: '2026-12-23', paymentDue: '2027-01-05' },
      }),
    ];

    const alerts = getUpcomingRenewals(projects, 30, now);
    expect(alerts).toHaveLength(3);
    expect(alerts[0]).toMatchObject({ projectId: 'p1', kind: 'Domain', severity: 'expired', daysLeft: -4 });
    expect(alerts[1]).toMatchObject({ projectId: 'p2', kind: 'Hosting', severity: 'urgent', daysLeft: 4 });
    expect(alerts[2]).toMatchObject({ projectId: 'p2', kind: 'Ödeme', severity: 'soon', daysLeft: 17 });
  });

  it('aggregates dashboard KPI stats', () => {
    const projects = [
      makeProject({
        id: 'p1',
        tasks: [
          { id: '1', text: 'A', done: false, createdAt: '' },
          { id: '2', text: 'B', done: true, createdAt: '' },
        ],
        renewals: { domainExpiry: '2026-12-25' },
      }),
      makeProject({
        id: 'p2',
        tasks: [{ id: '3', text: 'C', done: false, createdAt: '' }],
      }),
    ];

    const stats = getDashboardStats(
      projects,
      {
        p1: { projectId: 'p1', status: 'up', latencyMs: 120 },
        p2: { projectId: 'p2', status: 'down' },
      },
      now,
    );

    expect(stats.totalProjects).toBe(2);
    expect(stats.upCount).toBe(1);
    expect(stats.downCount).toBe(1);
    expect(stats.openTasksCount).toBe(2);
    expect(stats.upcomingRenewalsCount).toBe(1);
  });
});
