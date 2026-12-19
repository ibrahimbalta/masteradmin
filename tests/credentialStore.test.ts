import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { CredentialStore, type SecretCipher } from '../src/main/credentialStore';

const fakeCipher: SecretCipher = {
  isAvailable: () => true,
  encrypt: (plain) => `enc:${Buffer.from(plain, 'utf8').toString('base64')}`,
  decrypt: (encoded) => Buffer.from(encoded.replace(/^enc:/, ''), 'base64').toString('utf8'),
};

describe('CredentialStore', () => {
  let dir: string;
  let filePath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'masteradmin-creds-'));
    filePath = join(dir, 'credentials.json');
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('encrypts passwords on disk (never plaintext) and decrypts across reloads', () => {
    const store = new CredentialStore(filePath, fakeCipher);
    store.save('proj-1', { username: 'admin@site.com', password: 'SuperSecret123!', autoLogin: true });

    const raw = readFileSync(filePath, 'utf8');
    expect(raw).not.toContain('SuperSecret123!');

    const reloaded = new CredentialStore(filePath, fakeCipher);
    expect(reloaded.get('proj-1')).toEqual({
      username: 'admin@site.com',
      password: 'SuperSecret123!',
      autoLogin: true,
    });
    expect(reloaded.listSummaries()['proj-1']).toEqual({
      hasCredentials: true,
      username: 'admin@site.com',
      autoLogin: true,
    });

    reloaded.remove('proj-1');
    expect(reloaded.get('proj-1')).toBeNull();
  });

  it('rejects empty username or password', () => {
    const store = new CredentialStore(filePath, fakeCipher);
    expect(() => store.save('p1', { username: '', password: '123', autoLogin: false })).toThrow();
    expect(() => store.save('p1', { username: 'admin', password: '', autoLogin: false })).toThrow();
  });
});
