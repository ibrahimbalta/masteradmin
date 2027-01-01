import { describe, expect, it } from 'vitest';
import { canAddProject, PLAN_LIMITS } from '../src/shared/plans';

describe('plans', () => {
  it('enforces 5-project limit on starter plan', () => {
    expect(PLAN_LIMITS.starter.maxProjects).toBe(5);
    expect(canAddProject('starter', 0)).toBe(true);
    expect(canAddProject('starter', 4)).toBe(true);
    expect(canAddProject('starter', 5)).toBe(false);
    expect(canAddProject('starter', 12)).toBe(false);
  });

  it('allows unlimited projects on pro and agency plans', () => {
    expect(canAddProject('pro', 50)).toBe(true);
    expect(canAddProject('agency', 500)).toBe(true);
  });
});
