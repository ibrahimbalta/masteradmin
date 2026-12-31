import type { Project, ProjectStatus, UptimeResult } from './types';

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; color: string; bg: string }
> = {
  active: { label: 'Aktif', color: '#34d399', bg: 'rgba(16, 185, 129, 0.14)' },
  development: { label: 'Geliştirmede', color: '#60a5fa', bg: 'rgba(59, 130, 246, 0.16)' },
  maintenance: { label: 'Bakımda', color: '#fbbf24', bg: 'rgba(245, 158, 11, 0.16)' },
  paused: { label: 'Beklemede', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.16)' },
  completed: { label: 'Tamamlandı', color: '#c084fc', bg: 'rgba(168, 85, 247, 0.16)' },
};

export interface RenewalAlert {
  projectId: string;
  projectName: string;
  kind: 'Domain' | 'Hosting' | 'SSL' | 'Ödeme';
  date: string;
  daysLeft: number;
  severity: 'expired' | 'urgent' | 'soon';
}

export function daysUntil(isoDate?: string, now: Date = new Date()): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) return null;
  const [y, m, d] = isoDate.trim().split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (24 * 60 * 60 * 1000));
}

export function getProjectRenewalAlerts(
  project: Project,
  withinDays = 30,
  now: Date = new Date(),
): RenewalAlert[] {
  const checks: { kind: RenewalAlert['kind']; date?: string }[] = [
    { kind: 'Domain', date: project.renewals?.domainExpiry },
    { kind: 'Hosting', date: project.renewals?.hostingExpiry },
    { kind: 'SSL', date: project.renewals?.sslExpiry },
    { kind: 'Ödeme', date: project.renewals?.paymentDue },
  ];

  const alerts: RenewalAlert[] = [];
  for (const item of checks) {
    const diff = daysUntil(item.date, now);
    if (diff === null || diff > withinDays) continue;
    alerts.push({
      projectId: project.id,
      projectName: project.name,
      kind: item.kind,
      date: item.date!,
      daysLeft: diff,
      severity: diff < 0 ? 'expired' : diff <= 7 ? 'urgent' : 'soon',
    });
  }
  return alerts;
}

export function getUpcomingRenewals(
  projects: Project[],
  withinDays = 30,
  now: Date = new Date(),
): RenewalAlert[] {
  const all: RenewalAlert[] = [];
  for (const p of projects) {
    all.push(...getProjectRenewalAlerts(p, withinDays, now));
  }
  return all.sort((a, b) => a.daysLeft - b.daysLeft);
}

export function getDashboardStats(
  projects: Project[],
  uptimeById: Record<string, UptimeResult>,
  now: Date = new Date(),
) {
  let upCount = 0;
  let downCount = 0;
  let openTasksCount = 0;

  for (const p of projects) {
    const u = uptimeById[p.id];
    if (u?.status === 'up') upCount++;
    else if (u?.status === 'down') downCount++;
    openTasksCount += (p.tasks ?? []).filter((t) => !t.done).length;
  }

  const upcomingRenewals = getUpcomingRenewals(projects, 30, now);

  return {
    totalProjects: projects.length,
    upCount,
    downCount,
    openTasksCount,
    upcomingRenewalsCount: upcomingRenewals.length,
    upcomingRenewals,
  };
}
