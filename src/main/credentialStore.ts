import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { CredentialSummary, ProjectCredentials } from '../shared/types';

export interface SecretCipher {
  isAvailable(): boolean;
  encrypt(plain: string): string;
  decrypt(encoded: string): string;
}

interface StoredCredentialEntry {
  username: string;
  passwordEnc: string;
  encrypted: boolean;
  autoLogin: boolean;
}

export class CredentialStore {
  private map: Record<string, StoredCredentialEntry> = {};

  constructor(
    private readonly filePath: string,
    private readonly cipher: SecretCipher,
  ) {
    this.load();
  }

  get(projectId: string): ProjectCredentials | null {
    const entry = this.map[projectId];
    if (!entry) return null;
    try {
      const password = entry.encrypted
        ? this.cipher.decrypt(entry.passwordEnc)
        : Buffer.from(entry.passwordEnc, 'base64').toString('utf8');
      return {
        username: entry.username,
        password,
        autoLogin: entry.autoLogin,
      };
    } catch {
      return null;
    }
  }

  save(projectId: string, creds: ProjectCredentials): CredentialSummary {
    const username = creds.username.trim();
    const password = creds.password;
    if (!username || !password) {
      throw new Error('Kullanıcı adı ve şifre boş olamaz.');
    }

    const useCipher = this.cipher.isAvailable();
    const passwordEnc = useCipher
      ? this.cipher.encrypt(password)
      : Buffer.from(password, 'utf8').toString('base64');

    this.map[projectId] = {
      username,
      passwordEnc,
      encrypted: useCipher,
      autoLogin: Boolean(creds.autoLogin),
    };
    this.persist();
    return {
      hasCredentials: true,
      username,
      autoLogin: Boolean(creds.autoLogin),
    };
  }

  remove(projectId: string): void {
    if (projectId in this.map) {
      delete this.map[projectId];
      this.persist();
    }
  }

  listSummaries(): Record<string, CredentialSummary> {
    const out: Record<string, CredentialSummary> = {};
    for (const [id, entry] of Object.entries(this.map)) {
      out[id] = {
        hasCredentials: true,
        username: entry.username,
        autoLogin: entry.autoLogin,
      };
    }
    return out;
  }

  private load(): void {
    if (!existsSync(this.filePath)) {
      this.map = {};
      return;
    }
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8'));
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        this.map = parsed as Record<string, StoredCredentialEntry>;
      } else {
        this.map = {};
      }
    } catch {
      this.map = {};
    }
  }

  private persist(): void {
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    const tmp = `${this.filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.map, null, 2), 'utf8');
    renameSync(tmp, this.filePath);
  }
}
