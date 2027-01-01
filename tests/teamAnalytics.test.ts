import { describe, expect, it } from 'vitest';
import {
  computeProjectEffortSummaries,
  filterActivePresence,
  formatDuration,
  groupPresenceByProject,
} from '../src/shared/teamAnalytics';
import type { Project, TeamActivityLog, TeamPresenceItem } from '../src/shared/types';

function makeProject(id: string, name: string, monthlyFee?: number): Project {
  return {
    id,
    name,
    url: `https://${id}.example.com`,
    category: 'Müşteri Projeleri',
    color: '#2563eb',
    icon: 'globe',
    pinned: false,
    order: 0,
    faviconUrl: '',
    notes: '',
    extraLinks: [],
    status: 'active',
    client: {},
    tasks: [],
    logs: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    renewals: monthlyFee ? { monthlyFee } : {},
  };
}

describe('teamAnalytics', () => {
  it('formats durations cleanly across seconds, minutes, and hours', () => {
    expect(formatDuration(45)).toBe('45 sn');
    expect(formatDuration(600)).toBe('10 dk');
    expect(formatDuration(5040)).toBe('1s 24dk');
    expect(formatDuration(7200)).toBe('2 saat');
  });

  it('filters stale presence heartbeats and excludes current user from conflict badges', () => {
    const now = Date.parse('2027-01-01T12:00:00.000Z');
    const items: TeamPresenceItem[] = [
      {
        workspaceId: 'ws1',
        memberEmail: 'ahmet@ajans.com',
        memberName: 'Ahmet',
        projectId: 'p1',
        projectName: 'Kardly',
        startedAt: '2027-01-01T11:50:00.000Z',
        lastSeenAt: '2027-01-01T11:58:00.000Z',
      },
      {
        workspaceId: 'ws1',
        memberEmail: 'patron@ajans.com',
        memberName: 'Patron',
        projectId: 'p1',
        projectName: 'Kardly',
        startedAt: '2027-01-01T11:55:00.000Z',
        lastSeenAt: '2027-01-01T11:59:00.000Z',
      },
      {
        workspaceId: 'ws1',
        memberEmail: 'eski@ajans.com',
        memberName: 'Eski',
        projectId: 'p1',
        projectName: 'Kardly',
        startedAt: '2027-01-01T11:00:00.000Z',
        lastSeenAt: '2027-01-01T11:40:00.000Z',
      },
    ];

    const active = filterActivePresence(items, now);
    expect(active).toHaveLength(2);

    const grouped = groupPresenceByProject(active, 'patron@ajans.com');
    expect(grouped.p1).toHaveLength(1);
    expect(grouped.p1[0].memberName).toBe('Ahmet');
  });

  it('computes monthly effort and effective hourly profitability rate accurately', () => {
    const now = new Date('2027-01-15T10:00:00.000Z');
    const projects = [
      makeProject('p1', 'Kardly', 6000),
      makeProject('p2', 'LowMargin', 2000),
    ];
    const logs: TeamActivityLog[] = [
      {
        id: '1',
        workspaceId: 'ws1',
        memberEmail: 'ahmet@ajans.com',
        memberName: 'Ahmet',
        projectId: 'p1',
        projectName: 'Kardly',
        action: 'open',
        durationSeconds: 0,
        createdAt: '2027-01-10T10:00:00.000Z',
      },
      {
        id: '2',
        workspaceId: 'ws1',
        memberEmail: 'ahmet@ajans.com',
        memberName: 'Ahmet',
        projectId: 'p1',
        projectName: 'Kardly',
        action: 'close',
        durationSeconds: 7200, // 2 hours -> 6000 / 2 = 3000 TL/hr (healthy)
        createdAt: '2027-01-10T12:00:00.000Z',
      },
      {
        id: '3',
        workspaceId: 'ws1',
        memberEmail: 'zeynep@ajans.com',
        memberName: 'Zeynep',
        projectId: 'p2',
        projectName: 'LowMargin',
        action: 'close',
        durationSeconds: 36000, // 10 hours -> 2000 / 10 = 200 TL/hr (low)
        createdAt: '2027-01-12T12:00:00.000Z',
      },
      {
        id: '4',
        workspaceId: 'ws1',
        memberEmail: 'zeynep@ajans.com',
        memberName: 'Zeynep',
        projectId: 'p1',
        projectName: 'Kardly',
        action: 'close',
        durationSeconds: 18000, // previous month — must be ignored
        createdAt: '2026-12-20T12:00:00.000Z',
      },
    ];

    const summaries = computeProjectEffortSummaries(projects, logs, now);
    const p1 = summaries.find((s) => s.projectId === 'p1')!;
    const p2 = summaries.find((s) => s.projectId === 'p2')!;

    expect(p1.totalSeconds).toBe(7200);
    expect(p1.sessionCount).toBe(1);
    expect(p1.effectiveHourlyRate).toBe(3000);
    expect(p1.profitability).toBe('healthy');

    expect(p2.totalSeconds).toBe(36000);
    expect(p2.effectiveHourlyRate).toBe(200);
    expect(p2.profitability).toBe('low');
  });
});
