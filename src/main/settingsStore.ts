import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { AppSettings, Language, NotificationSettings, SettingsPatch, ThemeId } from '../shared/types';

const VALID_THEMES: ThemeId[] = ['midnight', 'obsidian', 'emerald', 'ocean', 'light'];
const VALID_LANGUAGES: Language[] = ['tr', 'en'];

interface StoredSettings {
  pinHash: string | null;
  pinSalt: string | null;
  lockOnStartup: boolean;
  closeToTray: boolean;
  theme: ThemeId;
  language: Language;
  notifications: NotificationSettings;
}

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  telegramBotToken: '',
  telegramChatId: '',
  webhookUrl: '',
  notifyOnDown: true,
  notifyOnRenewalDays: 7,
};

const DEFAULT_STORED: StoredSettings = {
  pinHash: null,
  pinSalt: null,
  lockOnStartup: false,
  closeToTray: true,
  theme: 'midnight',
  language: 'tr',
  notifications: { ...DEFAULT_NOTIFICATIONS },
};

function validatePinFormat(pin: string): string {
  const trimmed = pin.trim();
  if (!/^\d{4,8}$/.test(trimmed)) {
    throw new Error('PIN 4 ile 8 hane arasında sadece rakamlardan oluşmalıdır.');
  }
  return trimmed;
}

function hashPin(pin: string, salt: string): string {
  return scryptSync(pin, salt, 64).toString('hex');
}

export class SettingsStore {
  private data: StoredSettings = { ...DEFAULT_STORED };

  constructor(private readonly filePath: string) {
    this.load();
  }

  getPublic(): AppSettings {
    return {
      hasPin: Boolean(this.data.pinHash && this.data.pinSalt),
      lockOnStartup: this.data.lockOnStartup && Boolean(this.data.pinHash),
      closeToTray: this.data.closeToTray,
      theme: this.data.theme,
      language: this.data.language,
      notifications: { ...DEFAULT_NOTIFICATIONS, ...this.data.notifications },
    };
  }

  hasPin(): boolean {
    return Boolean(this.data.pinHash && this.data.pinSalt);
  }

  verifyPin(pin: string): boolean {
    if (!this.data.pinHash || !this.data.pinSalt) return false;
    const candidate = hashPin(pin.trim(), this.data.pinSalt);
    const expectedBuf = Buffer.from(this.data.pinHash, 'hex');
    const actualBuf = Buffer.from(candidate, 'hex');
    if (expectedBuf.length !== actualBuf.length) return false;
    return timingSafeEqual(expectedBuf, actualBuf);
  }

  setPin(newPin: string, currentPin?: string): AppSettings {
    if (this.hasPin()) {
      if (!currentPin || !this.verifyPin(currentPin)) {
        throw new Error('Mevcut PIN hatalı.');
      }
    }
    const valid = validatePinFormat(newPin);
    const salt = randomBytes(16).toString('hex');
    this.data.pinSalt = salt;
    this.data.pinHash = hashPin(valid, salt);
    this.save();
    return this.getPublic();
  }

  removePin(currentPin: string): AppSettings {
    if (!this.hasPin()) {
      return this.getPublic();
    }
    if (!this.verifyPin(currentPin)) {
      throw new Error('Mevcut PIN hatalı.');
    }
    this.data.pinHash = null;
    this.data.pinSalt = null;
    this.data.lockOnStartup = false;
    this.save();
    return this.getPublic();
  }

  update(patch: SettingsPatch): AppSettings {
    if (typeof patch.closeToTray === 'boolean') {
      this.data.closeToTray = patch.closeToTray;
    }
    if (typeof patch.lockOnStartup === 'boolean') {
      this.data.lockOnStartup = patch.lockOnStartup && this.hasPin();
    }
    if (patch.theme && VALID_THEMES.includes(patch.theme)) {
      this.data.theme = patch.theme;
    }
    if (patch.language && VALID_LANGUAGES.includes(patch.language)) {
      this.data.language = patch.language;
    }
    if (patch.notifications && typeof patch.notifications === 'object') {
      const n = patch.notifications;
      this.data.notifications = {
        ...DEFAULT_NOTIFICATIONS,
        ...this.data.notifications,
        ...(typeof n.telegramBotToken === 'string' ? { telegramBotToken: n.telegramBotToken.trim() } : {}),
        ...(typeof n.telegramChatId === 'string' ? { telegramChatId: n.telegramChatId.trim() } : {}),
        ...(typeof n.webhookUrl === 'string' ? { webhookUrl: n.webhookUrl.trim() } : {}),
        ...(typeof n.notifyOnDown === 'boolean' ? { notifyOnDown: n.notifyOnDown } : {}),
        ...(typeof n.notifyOnRenewalDays === 'number' && Number.isFinite(n.notifyOnRenewalDays)
          ? { notifyOnRenewalDays: Math.max(0, Math.min(60, Math.round(n.notifyOnRenewalDays))) }
          : {}),
      };
    }
    this.save();
    return this.getPublic();
  }

  private load(): void {
    if (!existsSync(this.filePath)) {
      this.data = { ...DEFAULT_STORED, notifications: { ...DEFAULT_NOTIFICATIONS } };
      return;
    }
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8'));
      const rawNotif = parsed?.notifications && typeof parsed.notifications === 'object' ? parsed.notifications : {};
      this.data = {
        pinHash: typeof parsed?.pinHash === 'string' ? parsed.pinHash : null,
        pinSalt: typeof parsed?.pinSalt === 'string' ? parsed.pinSalt : null,
        lockOnStartup: Boolean(parsed?.lockOnStartup),
        closeToTray: typeof parsed?.closeToTray === 'boolean' ? parsed.closeToTray : true,
        theme: VALID_THEMES.includes(parsed?.theme) ? parsed.theme : 'midnight',
        language: VALID_LANGUAGES.includes(parsed?.language) ? parsed.language : 'tr',
        notifications: {
          telegramBotToken: typeof rawNotif.telegramBotToken === 'string' ? rawNotif.telegramBotToken : '',
          telegramChatId: typeof rawNotif.telegramChatId === 'string' ? rawNotif.telegramChatId : '',
          webhookUrl: typeof rawNotif.webhookUrl === 'string' ? rawNotif.webhookUrl : '',
          notifyOnDown: typeof rawNotif.notifyOnDown === 'boolean' ? rawNotif.notifyOnDown : true,
          notifyOnRenewalDays:
            typeof rawNotif.notifyOnRenewalDays === 'number' && Number.isFinite(rawNotif.notifyOnRenewalDays)
              ? rawNotif.notifyOnRenewalDays
              : 7,
        },
      };
    } catch {
      this.data = { ...DEFAULT_STORED, notifications: { ...DEFAULT_NOTIFICATIONS } };
    }
  }

  private save(): void {
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    const tmp = `${this.filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    renameSync(tmp, this.filePath);
  }
}
