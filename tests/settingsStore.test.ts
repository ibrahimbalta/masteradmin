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
});
