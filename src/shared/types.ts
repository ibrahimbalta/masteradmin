export type ProjectStatus = 'active' | 'development' | 'maintenance' | 'paused' | 'completed';

export interface ProjectExtraLink {
  id: string;
  label: string;
  url: string;
}

export interface ProjectTask {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
}

export interface ProjectRenewal {
  domainExpiry?: string;
  hostingExpiry?: string;
  sslExpiry?: string;
  paymentDue?: string;
  monthlyFee?: number;
  feeNote?: string;
}

export interface ProjectClient {
  name?: string;
  phone?: string;
  email?: string;
}

export interface ProjectLogEntry {
  id: string;
  date: string;
  text: string;
}

export interface Project {
  id: string;
  name: string;
  url: string;
  category: string;
  color: string;
  icon: string;
  createdAt: string;
  pinned: boolean;
  order: number;
  faviconUrl: string | null;
  notes: string;
  extraLinks: ProjectExtraLink[];
  status: ProjectStatus;
  client: ProjectClient;
  renewals: ProjectRenewal;
  tasks: ProjectTask[];
  logs: ProjectLogEntry[];
  proxyUrl?: string;
}

export interface ProjectInput {
  name: string;
  url: string;
  category?: string;
  color?: string;
  icon?: string;
  pinned?: boolean;
  notes?: string;
  extraLinks?: ProjectExtraLink[];
  status?: ProjectStatus;
  client?: ProjectClient;
  renewals?: ProjectRenewal;
  tasks?: ProjectTask[];
  logs?: ProjectLogEntry[];
  proxyUrl?: string;
}

export interface TabState {
  projectId: string;
  url: string;
  title: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  loadError: string | null;
  suspended: boolean;
  faviconUrl: string | null;
}

export interface TabsSnapshot {
  tabs: TabState[];
  activeProjectId: string | null;
  splitProjectId: string | null;
}

export interface ViewBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type NavAction = 'back' | 'forward' | 'reload' | 'stop' | 'home';

export type ThemeId = 'midnight' | 'obsidian' | 'emerald' | 'ocean' | 'light';
export type Language = 'tr' | 'en';

export interface NotificationSettings {
  telegramBotToken?: string;
  telegramChatId?: string;
  webhookUrl?: string;
  notifyOnDown?: boolean;
  notifyOnRenewalDays?: number;
}

export type AiTone = 'formal' | 'friendly' | 'short' | 'en';

export interface AiSettings {
  geminiApiKey?: string;
  aiTone?: AiTone;
}

export interface EmployeeModeSettings {
  enabled: boolean;
  allowedProjectIds: string[];
}

export interface AppSettings {
  hasPin: boolean;
  lockOnStartup: boolean;
  closeToTray: boolean;
  theme: ThemeId;
  language?: Language;
  notifications?: NotificationSettings;
  ai?: AiSettings;
  employeeMode?: EmployeeModeSettings;
}

export interface SettingsPatch {
  lockOnStartup?: boolean;
  closeToTray?: boolean;
  theme?: ThemeId;
  language?: Language;
  notifications?: NotificationSettings;
  ai?: AiSettings;
  employeeMode?: EmployeeModeSettings;
  employeeModePin?: string;
}

export interface ProjectCredentials {
  username: string;
  password: string;
  autoLogin: boolean;
}

export interface CredentialSummary {
  hasCredentials: boolean;
  username: string;
  autoLogin: boolean;
}

export interface LockState {
  locked: boolean;
  hasPin: boolean;
}

export interface UptimeResult {
  projectId: string;
  status: 'up' | 'down' | 'checking' | 'unknown';
  statusCode?: number;
  latencyMs?: number;
  checkedAt?: string;
}

export type ShortcutAction =
  | { type: 'command-palette' }
  | { type: 'close-tab' }
  | { type: 'reload-tab' }
  | { type: 'capture-tab' }
  | { type: 'select-tab-index'; index: number };

export interface ImportSummary {
  added: number;
  skipped: number;
  projects: Project[];
}

export type TeamActivityAction = 'open' | 'close' | 'task_done' | 'screenshot' | 'revoke';

export interface TeamMemberRecord {
  id: string;
  workspaceId: string;
  ownerId: string;
  memberEmail: string;
  displayName: string;
  role: 'member' | 'manager';
  status: 'active' | 'revoked';
  allowedProjectIds: string[];
  revokedAt?: string | null;
  createdAt: string;
}

export interface TeamActivityLog {
  id: string;
  workspaceId: string;
  memberEmail: string;
  memberName: string;
  projectId: string;
  projectName: string;
  action: TeamActivityAction;
  durationSeconds: number;
  createdAt: string;
}

export interface TeamPresenceItem {
  workspaceId: string;
  memberEmail: string;
  memberName: string;
  projectId: string;
  projectName: string;
  startedAt: string;
  lastSeenAt: string;
}

export interface TeamTelemetrySnapshot {
  members: TeamMemberRecord[];
  logs: TeamActivityLog[];
  presence: TeamPresenceItem[];
  revokedForCurrentUser?: boolean;
}

export interface ProjectEffortSummary {
  projectId: string;
  projectName: string;
  totalSeconds: number;
  sessionCount: number;
  monthlyFee: number;
  effectiveHourlyRate: number | null;
  profitability: 'healthy' | 'tight' | 'low' | 'none';
}

export interface MasterAdminApi {
  projects: {
    list: () => Promise<Project[]>;
    create: (input: ProjectInput) => Promise<Project>;
    update: (id: string, input: ProjectInput) => Promise<Project>;
    remove: (id: string) => Promise<void>;
    togglePin: (id: string) => Promise<Project>;
    renameCategory: (oldName: string, newName: string) => Promise<Project[]>;
    reorder: (orderedIds: string[], movedId?: string, newCategory?: string) => Promise<Project[]>;
    exportToFile: () => Promise<{ canceled: boolean; filePath?: string }>;
    importFromFile: () => Promise<{ canceled: boolean; summary?: ImportSummary }>;
    inspectDomain: (url: string) => Promise<{
      host: string;
      sslExpiry?: string;
      domainExpiry?: string;
      sslIssuer?: string;
    }>;
  };
  tabs: {
    getState: () => Promise<TabsSnapshot>;
    open: (projectId: string) => Promise<TabsSnapshot>;
    activate: (projectId: string) => Promise<TabsSnapshot>;
    close: (projectId: string) => Promise<TabsSnapshot>;
    suspend: (projectId: string) => Promise<TabsSnapshot>;
    setSplit: (projectId: string | null) => Promise<TabsSnapshot>;
    navigate: (projectId: string, action: NavAction) => Promise<void>;
    captureScreenshot: (projectId: string) => Promise<{ ok: boolean }>;
    onUpdated: (listener: (snapshot: TabsSnapshot) => void) => () => void;
  };
  view: {
    setBounds: (bounds: ViewBounds) => Promise<void>;
    setOverlayHidden: (hidden: boolean) => Promise<void>;
  };
  shell: {
    openExternal: (url: string) => Promise<void>;
  };
  settings: {
    get: () => Promise<AppSettings>;
    update: (patch: SettingsPatch) => Promise<AppSettings>;
    setPin: (newPin: string, currentPin?: string) => Promise<AppSettings>;
    removePin: (currentPin: string) => Promise<AppSettings>;
  };
  lock: {
    getState: () => Promise<LockState>;
    lock: () => Promise<LockState>;
    unlock: (pin: string) => Promise<{ ok: boolean; state: LockState }>;
    onChanged: (listener: (state: LockState) => void) => () => void;
  };
  uptime: {
    getAll: () => Promise<Record<string, UptimeResult>>;
    checkAll: () => Promise<Record<string, UptimeResult>>;
    onUpdated: (listener: (results: Record<string, UptimeResult>) => void) => () => void;
  };
  shortcuts: {
    onAction: (listener: (action: ShortcutAction) => void) => () => void;
  };
  credentials: {
    get: (projectId: string) => Promise<ProjectCredentials | null>;
    save: (projectId: string, creds: ProjectCredentials) => Promise<CredentialSummary>;
    remove: (projectId: string) => Promise<void>;
    listSummaries: () => Promise<Record<string, CredentialSummary>>;
    fillNow: (projectId: string, submit?: boolean) => Promise<boolean>;
  };
  notifications: {
    sendTest: () => Promise<{ ok: boolean; message: string }>;
  };
  ai: {
    generateReport: (payload: {
      project: Project;
      uptime?: UptimeResult;
      tone?: AiTone;
    }) => Promise<{ ok: boolean; text?: string; error?: string }>;
  };
}

declare global {
  interface Window {
    masterAdmin: MasterAdminApi;
  }
}
