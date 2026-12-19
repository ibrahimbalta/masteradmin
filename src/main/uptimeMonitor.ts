import type { Project, UptimeResult } from '../shared/types';

export type FetchLike = (
  url: string,
  init?: { method?: string; signal?: AbortSignal; redirect?: 'follow' | 'manual' },
) => Promise<{ status: number }>;

export class UptimeMonitor {
  private results: Record<string, UptimeResult> = {};
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly getProjects: () => Project[],
    private readonly onUpdate: (results: Record<string, UptimeResult>) => void,
    private readonly fetchImpl: FetchLike = (url, init) => fetch(url, init),
    private readonly timeoutMs = 8000,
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

    await Promise.all(projects.map((p) => this.checkOne(p)));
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
      this.emit();
      return result;
    } finally {
      clearTimeout(timeout);
    }
  }

  private emit(): void {
    this.onUpdate(this.getAll());
  }
}
