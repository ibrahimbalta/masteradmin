import { describe, expect, it } from 'vitest';
import { buildClientReportPrompt, generateGeminiClientReport } from '../src/shared/aiReport';
import type { Project } from '../src/shared/types';

const sampleProject: Project = {
  id: 'p1',
  name: 'KolayWebci',
  url: 'https://kolaywebci.com/wp-admin',
  category: 'Müşteri Projeleri',
  color: '#3b82f6',
  icon: 'KW',
  createdAt: '2026-01-01T00:00:00.000Z',
  pinned: false,
  order: 0,
  faviconUrl: null,
  notes: 'Hız optimizasyonu yapıldı',
  extraLinks: [],
  status: 'active',
  client: { name: 'Ahmet Yılmaz' },
  renewals: { domainExpiry: '2027-02-01' },
  tasks: [{ id: 't1', text: 'SSL kontrolü', done: true, createdAt: '2026-01-01T00:00:00.000Z' }],
  logs: [],
};

describe('aiReport', () => {
  it('builds prompt containing real project data without inventing metrics', () => {
    const prompt = buildClientReportPrompt(
      sampleProject,
      { projectId: 'p1', status: 'up', latencyMs: 84 },
      'formal',
    );
    expect(prompt).toContain('KolayWebci');
    expect(prompt).toContain('Ahmet Yılmaz');
    expect(prompt).toContain('Online (84ms)');
    expect(prompt).toContain('SSL kontrolü');
  });

  it('returns clear error when Gemini API key is missing', async () => {
    const res = await generateGeminiClientReport('', sampleProject, undefined, 'formal');
    expect(res.ok).toBe(false);
    expect(res.error).toContain('Gemini API Key');
  });
});
