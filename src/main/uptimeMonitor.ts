import type { Project, UptimeResult } from '../shared/types';

export type FetchLike = (
  url: string,
  init?: { method?: string; signal?: AbortSignal; redirect?: 'follow' | 'manual' },
) => Promise<{ status: number }>;

export class UptimeMonitor {
  private results: Record<string, UptimeResult> = {};
  private lastKnownStatus: Record<string, 'up' | 'down'> = {};
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly getProjects: () => Project[],
    private readonly onUpdate: (results: Record<string, UptimeResult>) => void,
    private readonly fetchImpl: FetchLike = (url, init) => fetch(url, init),
    private readonly timeoutMs = 8000,
    private readonly onStatusTransition?: (
      project: Project,
      previous: 'up' | 'down' | undefined,
      next: UptimeResult,
    ) => void,
  ) {}

  getAll(): Record<string, UptimeResult> {
    return { ...this.results };
  }

  start(intervalMs = 5 * 60 * 1000): void {
    this.stop();
    void this.checkAll();
    this.timer = setInterval(() => {
      void this.checkAll();
    }, intervalMs);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async checkAll(): Promise<Record<string, UptimeResult>> {
    const projects = this.getProjects();
    const activeIds = new Set(projects.map((p) => p.id));
    for (const id of Object.keys(this.results)) {
      if (!activeIds.has(id)) {
        delete this.results[id];
      }
    }

    for (const p of projects) {
      this.results[p.id] = {
        ...(this.results[p.id] ?? { projectId: p.id }),
        projectId: p.id,
        status: 'checking',
      };
    }
    this.emit();

    const concurrency = 6;
    let cursor = 0;
    const workers = Array.from({ length: Math.min(concurrency, projects.length) }, async () => {
      while (cursor < projects.length) {
        const idx = cursor++;
        await this.checkOne(projects[idx]);
      }
    });
    await Promise.all(workers);
    return this.getAll();
  }

  async checkOne(project: Project): Promise<UptimeResult> {
    const started = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      let res = await this.fetchImpl(project.url, {
        method: 'HEAD',
        signal: controller.signal,
        redirect: 'follow',
      });
      if (res.status === 405 || res.status === 501) {
        res = await this.fetchImpl(project.url, {
          method: 'GET',
          signal: controller.signal,
          redirect: 'follow',
        });
      }
      const latencyMs = Math.max(1, Date.now() - started);
      const result: UptimeResult = {
        projectId: project.id,
        status: res.status < 500 ? 'up' : 'down',
        statusCode: res.status,
        latencyMs,
        checkedAt: new Date().toISOString(),
      };
      this.results[project.id] = result;
      this.recordTransition(project, result);
      this.emit();
      return result;
    } catch {
      const result: UptimeResult = {
        projectId: project.id,
        status: 'down',
        latencyMs: Date.now() - started,
        checkedAt: new Date().toISOString(),
      };
      this.results[project.id] = result;
      this.recordTransition(project, result);
      this.emit();
      return result;
    } finally {
      clearTimeout(timeout);
    }
  }

  private recordTransition(project: Project, next: UptimeResult): void {
    if (next.status !== 'up' && next.status !== 'down') return;
    const prev = this.lastKnownStatus[project.id];
    this.lastKnownStatus[project.id] = next.status;
    if (prev !== next.status) {
      if (next.status === 'down' || (prev === 'down' && next.status === 'up')) {
        this.onStatusTransition?.(project, prev, next);
      }
    }
  }

  private emit(): void {
    this.onUpdate(this.getAll());
  }
}
