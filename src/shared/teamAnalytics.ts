import type {
  Project,
  ProjectEffortSummary,
  TeamActivityLog,
  TeamPresenceItem,
} from './types';

export const DEFAULT_PRESENCE_STALE_MS = 5 * 60 * 1000;

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe < 60) return `${safe} sn`;
  const totalMinutes = Math.round(safe / 60);
  if (totalMinutes < 60) return `${totalMinutes} dk`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}s ${mins}dk` : `${hours} saat`;
}

export function filterActivePresence(
  items: TeamPresenceItem[],
  nowMs = Date.now(),
  staleMs = DEFAULT_PRESENCE_STALE_MS,
): TeamPresenceItem[] {
  return items.filter((item) => {
    const seen = Date.parse(item.lastSeenAt);
    if (Number.isNaN(seen)) return false;
    return nowMs - seen <= staleMs;
  });
}

export function groupPresenceByProject(
  items: TeamPresenceItem[],
  currentUserEmail?: string,
): Record<string, TeamPresenceItem[]> {
  const me = currentUserEmail?.trim().toLowerCase();
  const grouped: Record<string, TeamPresenceItem[]> = {};
  for (const item of items) {
    if (me && item.memberEmail.trim().toLowerCase() === me) continue;
    if (!grouped[item.projectId]) grouped[item.projectId] = [];
    grouped[item.projectId].push(item);
  }
  return grouped;
}

export function computeProjectEffortSummaries(
  projects: Project[],
  logs: TeamActivityLog[],
  now = new Date(),
): ProjectEffortSummary[] {
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const statsByProject = new Map<string, { seconds: number; sessions: number }>();

  for (const log of logs) {
    const ts = new Date(log.createdAt);
    if (Number.isNaN(ts.getTime())) continue;
    if (ts.getFullYear() !== currentYear || ts.getMonth() !== currentMonth) continue;

    const existing = statsByProject.get(log.projectId) ?? { seconds: 0, sessions: 0 };
    if (log.action === 'close' && log.durationSeconds > 0) {
      existing.seconds += log.durationSeconds;
    }
    if (log.action === 'open') {
      existing.sessions += 1;
    }
    statsByProject.set(log.projectId, existing);
  }

  const summaries: ProjectEffortSummary[] = projects.map((p) => {
    const agg = statsByProject.get(p.id) ?? { seconds: 0, sessions: 0 };
    const monthlyFee = Number(p.renewals?.monthlyFee || 0);
    const hours = agg.seconds / 3600;
    const effectiveHourlyRate =
      monthlyFee > 0 && hours >= 0.05 ? Math.round(monthlyFee / hours) : null;

    let profitability: ProjectEffortSummary['profitability'] = 'none';
    if (effectiveHourlyRate !== null) {
      if (effectiveHourlyRate >= 750) profitability = 'healthy';
      else if (effectiveHourlyRate >= 350) profitability = 'tight';
      else profitability = 'low';
    }

    return {
      projectId: p.id,
      projectName: p.name,
      totalSeconds: agg.seconds,
      sessionCount: agg.sessions,
      monthlyFee,
      effectiveHourlyRate,
      profitability,
    };
  });

  return summaries.sort((a, b) => b.totalSeconds - a.totalSeconds || b.monthlyFee - a.monthlyFee);
}
