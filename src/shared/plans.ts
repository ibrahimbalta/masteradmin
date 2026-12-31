export type PlanTier = 'starter' | 'pro' | 'agency';

export interface PlanLimits {
  tier: PlanTier;
  maxProjects: number | null; // null = unlimited
  cloudSync: boolean;
  backgroundUptimeAlerts: boolean;
  pdfReports: boolean;
  maxTeamMembers: number;
}

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  starter: {
    tier: 'starter',
    maxProjects: 5,
    cloudSync: false,
    backgroundUptimeAlerts: false,
    pdfReports: false,
    maxTeamMembers: 1,
  },
  pro: {
    tier: 'pro',
    maxProjects: null,
    cloudSync: true,
    backgroundUptimeAlerts: true,
    pdfReports: true,
    maxTeamMembers: 1,
  },
  agency: {
    tier: 'agency',
    maxProjects: null,
    cloudSync: true,
    backgroundUptimeAlerts: true,
    pdfReports: true,
    maxTeamMembers: 5,
  },
};

export function canAddProject(tier: PlanTier, currentProjectCount: number): boolean {
  const limit = PLAN_LIMITS[tier].maxProjects;
  if (limit === null) return true;
  return currentProjectCount < limit;
}
