import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { SettingsStore } from '../src/main/settingsStore';

describe('SettingsStore', () => {
  let dir: string;
  let filePath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'masteradmin-settings-'));
    filePath = join(dir, 'settings.json');
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('defaults to no PIN, closeToTray enabled, midnight theme, and tr language', () => {
    const store = new SettingsStore(filePath);
    expect(store.getPublic()).toEqual({
      hasPin: false,
      lockOnStartup: false,
      closeToTray: true,
      theme: 'midnight',
      language: 'tr',
      notifications: {
        telegramBotToken: '',
        telegramChatId: '',
        webhookUrl: '',
        notifyOnDown: true,
        notifyOnRenewalDays: 7,
      },
      ai: {
        geminiApiKey: '',
        aiTone: 'formal',
      },
      employeeMode: {
        enabled: false,
        allowedProjectIds: [],
      },
    });
    expect(store.update({ theme: 'emerald', language: 'en' })).toMatchObject({
      theme: 'emerald',
      language: 'en',
    });
    const reloaded = new SettingsStore(filePath);
    expect(reloaded.getPublic().language).toBe('en');
  });

  it('hashes PIN with salt (never plaintext) and verifies correctly across reloads', () => {
    const store = new SettingsStore(filePath);
    store.setPin('4829');

    const rawFile = readFileSync(filePath, 'utf8');
    expect(rawFile).not.toContain('4829');
    expect(store.verifyPin('4829')).toBe(true);
    expect(store.verifyPin('0000')).toBe(false);

    const reloaded = new SettingsStore(filePath);
    expect(reloaded.hasPin()).toBe(true);
    expect(reloaded.verifyPin('4829')).toBe(true);
  });

  it('rejects invalid PIN formats', () => {
    const store = new SettingsStore(filePath);
    expect(() => store.setPin('12')).toThrow();
    expect(() => store.setPin('abcd')).toThrow();
    expect(() => store.setPin('123456789')).toThrow();
  });

  it('requires current PIN to change or remove an existing PIN', () => {
    const store = new SettingsStore(filePath);
    store.setPin('1234');
    store.update({ lockOnStartup: true });
    expect(store.getPublic().lockOnStartup).toBe(true);

    expect(() => store.setPin('5678', '9999')).toThrow();
    store.setPin('5678', '1234');
    expect(store.verifyPin('5678')).toBe(true);

    expect(() => store.removePin('1234')).toThrow();
    store.removePin('5678');
    expect(store.hasPin()).toBe(false);
    expect(store.getPublic().lockOnStartup).toBe(false);
  });

  it('encrypts geminiApiKey and telegramBotToken at rest when cipher is available', () => {
    const mockCipher = {
      isAvailable: () => true,
      encrypt: (plain: string) => Buffer.from(`sealed:${plain}`).toString('base64'),
      decrypt: (enc: string) => Buffer.from(enc, 'base64').toString('utf8').replace(/^sealed:/, ''),
    };
    const store = new SettingsStore(filePath, mockCipher);
    store.update({
      ai: { geminiApiKey: 'AIzaTestSecret123', aiTone: 'friendly' },
      notifications: { telegramBotToken: '999:bot-secret', telegramChatId: '12345' },
    });

    const disk = readFileSync(filePath, 'utf8');
    expect(disk).not.toContain('AIzaTestSecret123');
    expect(disk).not.toContain('999:bot-secret');
    expect(disk).toContain('enc:');

    const reloaded = new SettingsStore(filePath, mockCipher);
    expect(reloaded.getPublic().ai?.geminiApiKey).toBe('AIzaTestSecret123');
    expect(reloaded.getPublic().notifications?.telegramBotToken).toBe('999:bot-secret');
  });

  it('requires owner PIN to disable active employeeMode when a PIN is set', () => {
    const store = new SettingsStore(filePath);
    store.setPin('4321');
    store.update({ employeeMode: { enabled: true, allowedProjectIds: ['p1'] } });

    expect(() =>
      store.update({ employeeMode: { enabled: false, allowedProjectIds: ['p1'] } }),
    ).toThrow();
    expect(() =>
      store.update({
        employeeMode: { enabled: false, allowedProjectIds: ['p1'] },
        employeeModePin: '0000',
      }),
    ).toThrow();

    const updated = store.update({
      employeeMode: { enabled: false, allowedProjectIds: ['p1'] },
      employeeModePin: '4321',
    });
    expect(updated.employeeMode?.enabled).toBe(false);
  });
});
