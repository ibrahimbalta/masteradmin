import * as tls from 'node:tls';

export interface DomainInspectionResult {
  host: string;
  sslExpiry?: string;
  domainExpiry?: string;
  sslIssuer?: string;
}

function toIsoDate(raw: string | Date | undefined): string | undefined {
  if (!raw) return undefined;
  const d = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(d.getTime())) return undefined;
  const y = d.getUTCFullYear();
  if (y < 2000 || y > 2099) return undefined;
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function extractRootDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/^www\./, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const lastTwo = parts.slice(-2).join('.');
  const multiTlds = new Set([
    'com.tr',
    'net.tr',
    'org.tr',
    'gen.tr',
    'web.tr',
    'co.uk',
    'org.uk',
    'com.au',
    'co.jp',
    'com.br',
  ]);
  if (multiTlds.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return lastTwo;
}

function fetchSslExpiry(hostname: string, port = 443, timeoutMs = 6000): Promise<{ expiry?: string; issuer?: string }> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: { expiry?: string; issuer?: string }) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };

    try {
      const socket = tls.connect(
        {
          host: hostname,
          port,
          servername: hostname,
          rejectUnauthorized: false,
          timeout: timeoutMs,
        },
        () => {
          try {
            const cert = socket.getPeerCertificate();
            const expiry = toIsoDate(cert?.valid_to);
            const issuer = typeof cert?.issuer?.O === 'string' ? cert.issuer.O : undefined;
            socket.end();
            finish({ expiry, issuer });
          } catch {
            socket.destroy();
            finish({});
          }
        },
      );
      socket.on('timeout', () => {
        socket.destroy();
        finish({});
      });
      socket.on('error', () => {
        socket.destroy();
        finish({});
      });
    } catch {
      finish({});
    }
  });
}

async function fetchRdapExpiry(rootDomain: string, timeoutMs = 6500): Promise<string | undefined> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(rootDomain)}`, {
      signal: controller.signal,
      headers: { Accept: 'application/rdap+json, application/json' },
    });
    if (!res.ok) return undefined;
    const data = (await res.json().catch(() => null)) as {
      events?: { eventAction?: string; eventDate?: string }[];
    } | null;
    if (!Array.isArray(data?.events)) return undefined;
    const exp = data.events.find(
      (ev) =>
        typeof ev?.eventAction === 'string' &&
        ev.eventAction.toLowerCase().includes('expir') &&
        typeof ev.eventDate === 'string',
    );
    return toIsoDate(exp?.eventDate);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

export async function inspectProjectDomain(rawUrl: string): Promise<DomainInspectionResult> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
  } catch {
    return { host: rawUrl };
  }

  const host = parsed.hostname;
  const rootDomain = extractRootDomain(host);
  const port = parsed.port ? Number(parsed.port) : 443;

  const [ssl, domainExpiry] = await Promise.all([
    parsed.protocol === 'https:'
      ? fetchSslExpiry(host, port)
      : Promise.resolve<{ expiry?: string; issuer?: string }>({}),
    fetchRdapExpiry(rootDomain),
  ]);

  return {
    host,
    sslExpiry: ssl.expiry,
    sslIssuer: ssl.issuer,
    domainExpiry,
  };
}
