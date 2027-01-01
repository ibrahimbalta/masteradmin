import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { SecretCipher } from './credentialStore';
import type { AiSettings, AiTone, AppSettings, EmployeeModeSettings, Language, NotificationSettings, SettingsPatch, ThemeId } from '../shared/types';

const ENC_PREFIX = 'enc:';

const VALID_THEMES: ThemeId[] = ['midnight', 'obsidian', 'emerald', 'ocean', 'light'];
const VALID_LANGUAGES: Language[] = ['tr', 'en'];
const VALID_TONES: AiTone[] = ['formal', 'friendly', 'short', 'en'];

interface StoredSettings {
  pinHash: string | null;
  pinSalt: string | null;
  lockOnStartup: boolean;
  closeToTray: boolean;
  theme: ThemeId;
  language: Language;
  notifications: NotificationSettings;
  ai: AiSettings;
  employeeMode: EmployeeModeSettings;
}

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  telegramBotToken: '',
  telegramChatId: '',
  webhookUrl: '',
  notifyOnDown: true,
  notifyOnRenewalDays: 7,
};

const DEFAULT_AI: AiSettings = {
  geminiApiKey: '',
  aiTone: 'formal',
};

const DEFAULT_EMPLOYEE_MODE: EmployeeModeSettings = {
  enabled: false,
  allowedProjectIds: [],
};

const DEFAULT_STORED: StoredSettings = {
  pinHash: null,
  pinSalt: null,
  lockOnStartup: false,
  closeToTray: true,
  theme: 'midnight',
  language: 'tr',
  notifications: { ...DEFAULT_NOTIFICATIONS },
  ai: { ...DEFAULT_AI },
  employeeMode: { ...DEFAULT_EMPLOYEE_MODE },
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

  constructor(
    private readonly filePath: string,
    private readonly cipher?: SecretCipher,
  ) {
    this.load();
  }

  private encryptSecret(plain: string): string {
    if (!plain) return '';
    if (this.cipher?.isAvailable()) {
      try {
        return `${ENC_PREFIX}${this.cipher.encrypt(plain)}`;
      } catch {
        return plain;
      }
    }
    return plain;
  }

  private decryptSecret(stored: string): string {
    if (!stored) return '';
    if (stored.startsWith(ENC_PREFIX)) {
      if (!this.cipher?.isAvailable()) return '';
      try {
        return this.cipher.decrypt(stored.slice(ENC_PREFIX.length));
      } catch {
        return '';
      }
    }
    return stored;
  }

  getPublic(): AppSettings {
    return {
      hasPin: Boolean(this.data.pinHash && this.data.pinSalt),
      lockOnStartup: this.data.lockOnStartup && Boolean(this.data.pinHash),
      closeToTray: this.data.closeToTray,
      theme: this.data.theme,
      language: this.data.language,
      notifications: { ...DEFAULT_NOTIFICATIONS, ...this.data.notifications },
      ai: { ...DEFAULT_AI, ...this.data.ai },
      employeeMode: {
        enabled: Boolean(this.data.employeeMode?.enabled),
        allowedProjectIds: Array.isArray(this.data.employeeMode?.allowedProjectIds)
          ? [...this.data.employeeMode.allowedProjectIds]
          : [],
      },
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
    if (patch.ai && typeof patch.ai === 'object') {
      const a = patch.ai;
      this.data.ai = {
        ...DEFAULT_AI,
        ...this.data.ai,
        ...(typeof a.geminiApiKey === 'string' ? { geminiApiKey: a.geminiApiKey.trim() } : {}),
        ...(a.aiTone && VALID_TONES.includes(a.aiTone) ? { aiTone: a.aiTone } : {}),
      };
    }
    if (patch.employeeMode && typeof patch.employeeMode === 'object') {
      const em = patch.employeeMode;
      const currentlyEnabled = Boolean(this.data.employeeMode?.enabled);
      const nextEnabled = typeof em.enabled === 'boolean' ? em.enabled : currentlyEnabled;
      // Require owner PIN verification to disable or modify an active Employee Mode when a PIN is set
      if (currentlyEnabled && this.hasPin()) {
        if (!patch.employeeModePin || !this.verifyPin(patch.employeeModePin)) {
          throw new Error('Çalışan modunu değiştirmek için mevcut yönetici PIN kodu gereklidir.');
        }
      }
      this.data.employeeMode = {
        enabled: nextEnabled,
        allowedProjectIds: Array.isArray(em.allowedProjectIds)
          ? em.allowedProjectIds.filter((x): x is string => typeof x === 'string')
          : (this.data.employeeMode?.allowedProjectIds ?? []),
      };
    }
    this.save();
    return this.getPublic();
  }

  private load(): void {
    if (!existsSync(this.filePath)) {
      this.data = {
        ...DEFAULT_STORED,
        notifications: { ...DEFAULT_NOTIFICATIONS },
        ai: { ...DEFAULT_AI },
        employeeMode: { ...DEFAULT_EMPLOYEE_MODE },
      };
      return;
    }
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8'));
      const rawNotif = parsed?.notifications && typeof parsed.notifications === 'object' ? parsed.notifications : {};
      const rawAi = parsed?.ai && typeof parsed.ai === 'object' ? parsed.ai : {};
      const rawEm = parsed?.employeeMode && typeof parsed.employeeMode === 'object' ? parsed.employeeMode : {};
      this.data = {
        pinHash: typeof parsed?.pinHash === 'string' ? parsed.pinHash : null,
        pinSalt: typeof parsed?.pinSalt === 'string' ? parsed.pinSalt : null,
        lockOnStartup: Boolean(parsed?.lockOnStartup),
        closeToTray: typeof parsed?.closeToTray === 'boolean' ? parsed.closeToTray : true,
        theme: VALID_THEMES.includes(parsed?.theme) ? parsed.theme : 'midnight',
        language: VALID_LANGUAGES.includes(parsed?.language) ? parsed.language : 'tr',
        notifications: {
          telegramBotToken:
            typeof rawNotif.telegramBotToken === 'string'
              ? this.decryptSecret(rawNotif.telegramBotToken)
              : '',
          telegramChatId: typeof rawNotif.telegramChatId === 'string' ? rawNotif.telegramChatId : '',
          webhookUrl: typeof rawNotif.webhookUrl === 'string' ? rawNotif.webhookUrl : '',
          notifyOnDown: typeof rawNotif.notifyOnDown === 'boolean' ? rawNotif.notifyOnDown : true,
          notifyOnRenewalDays:
            typeof rawNotif.notifyOnRenewalDays === 'number' && Number.isFinite(rawNotif.notifyOnRenewalDays)
              ? rawNotif.notifyOnRenewalDays
              : 7,
        },
        ai: {
          geminiApiKey:
            typeof rawAi.geminiApiKey === 'string' ? this.decryptSecret(rawAi.geminiApiKey) : '',
          aiTone: VALID_TONES.includes(rawAi.aiTone) ? rawAi.aiTone : 'formal',
        },
        employeeMode: {
          enabled: Boolean(rawEm.enabled),
          allowedProjectIds: Array.isArray(rawEm.allowedProjectIds)
            ? rawEm.allowedProjectIds.filter((x: unknown): x is string => typeof x === 'string')
            : [],
        },
      };
    } catch {
      this.data = {
        ...DEFAULT_STORED,
        notifications: { ...DEFAULT_NOTIFICATIONS },
        ai: { ...DEFAULT_AI },
        employeeMode: { ...DEFAULT_EMPLOYEE_MODE },
      };
    }
  }

  private save(): void {
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    const serialized: StoredSettings = {
      ...this.data,
      notifications: {
        ...this.data.notifications,
        telegramBotToken: this.encryptSecret(this.data.notifications.telegramBotToken || ''),
      },
      ai: {
        ...this.data.ai,
        geminiApiKey: this.encryptSecret(this.data.ai.geminiApiKey || ''),
      },
    };
    const tmp = `${this.filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(serialized, null, 2), 'utf8');
    renameSync(tmp, this.filePath);
  }
}
