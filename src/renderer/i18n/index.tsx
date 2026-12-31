import { createContext, useContext, type ReactNode } from 'react';
import type { Language, ProjectStatus } from '../../shared/types';

export const TRANSLATIONS = {
  tr: {
    // Common
    all: 'Tümü',
    add: 'Ekle',
    cancel: 'İptal',
    delete: 'Sil',
    save: 'Kaydet',
    settings: 'Ayarlar',
    lock: 'Kilitle',
    setupPin: 'PIN Kur',
    dashboard: 'Pano',
    projects: 'Projeler',
    tasks: 'Görevler',
    quickSearch: 'Hızlı Ara',

    // Dashboard
    liveCommandCenter: 'Canlı Yönetim Merkezi',
    dashboardTitleLead: 'Proje Takip',
    dashboardTitleAccent: 'Panosu',
    dashboardSubtitle:
      'Tüm projelerinizin canlı durumu, yaklaşan yenilemeler ve bekleyen görevler tek ekranda.',
    checkStatus: 'Durumları Kontrol Et',
    checkingStatus: 'Kontrol Ediliyor...',
    addNewProject: 'Yeni Proje Ekle',
    totalProjects: 'Toplam Proje',
    onlineSites: 'Çevrimiçi Site',
    pendingTasks: 'Bekleyen Görev',
    upcomingRenewals: 'Yaklaşan Yenileme (30g)',
    activeCount: 'aktif',
    downCount: 'kapalı',
    projectCount: 'proje',
    allDone: 'Tümü tamam',
    urgentCount: 'acil',
    approaching: 'Yaklaşıyor',
    upToDate: 'Güncel',
    renewalBannerTitle: 'Yaklaşan Domain / Hosting / Ödeme Tarihleri',
    viewDetails: 'Detayları Gör',
    searchProjectsPlaceholder: 'Proje, müşteri veya URL ara...',
    clearSearch: 'Aramayı temizle',
    allStatuses: 'Tüm Durumlar',
    noProjectsTitle: 'Henüz hiç proje eklemediniz',
    noProjectsDesc:
      'İlk projenizi ekleyerek hem admin panelini izole oturumla tek tıkla açın hem de görev ve yenileme tarihlerini takip edin.',
    addFirstProject: 'İlk Projeni Ekle',
    noResultsTitle: 'Sonuç bulunamadı',
    noResultsDesc: 'Seçili filtrelere veya arama terimine uyan proje yok.',
    resetFilters: 'Filtreleri Sıfırla',
    online: 'Çevrimiçi',
    unreachable: 'Erişilemiyor',
    checking: 'Kontrol ediliyor',
    openTasksSuffix: 'açık görev',
    lastAction: 'Son işlem',
    openAdminPanel: 'Admin Paneli Aç',
    trackAndDetail: 'Takip & Detay',
    daysOverdue: (n: number) => `${n} gün geçti`,
    daysToday: 'Bugün!',
    daysLeft: (n: number) => `${n} gün kaldı`,

    // Status labels
    statusLabels: {
      active: 'Aktif',
      development: 'Geliştirmede',
      maintenance: 'Bakımda',
      paused: 'Beklemede',
      completed: 'Tamamlandı',
    } as Record<ProjectStatus, string>,

    // Sidebar
    sidebarSearchPlaceholder: 'Proje, grup veya not ara...',
    pinnedSection: 'Sabitlenenler',
    noProjectsSidebar: 'Henüz proje eklenmedi.',
    noMatchesSidebar: 'Aramayla eşleşen proje yok.',
    switchToDark: 'Koyu temaya geç',
    switchToLight: 'Aydınlık temaya geç',

    // Settings
    themeAndLook: 'Tema & Görünüm',
    languageLabel: 'Dil / Language',
    appLock: 'Uygulama Kilidi',
    backupTitle: 'Yedekleme & Eşitleme (JSON)',
    exportJson: 'Dışa Aktar',
    importJson: 'İçe Aktar',
    systemTray: 'Sistem Tepsisi',
    closeToTrayLabel: 'Pencereyi kapatınca arka planda sistem tepsisine küçült',
    developerLabel: 'Geliştirici',

    // Smart Dashboard v4
    tabProjects: 'Projeler',
    tabTasksCenter: 'Görev Merkezi',
    tabRenewalsCenter: 'Yenileme Takvimi',
    viewGrid: 'Kart Görünümü',
    viewTable: 'Tablo Görünümü',
    smartAll: 'Tümü',
    smartDown: 'Sorunlu',
    smartRenewals: 'Yenileme Yaklaşan',
    smartOpenTasks: 'Açık Görevli',
    sortDefault: 'Varsayılan Sıra',
    sortName: 'İsme Göre (A–Z)',
    sortRenewal: 'En Yakın Yenileme',
    sortTasks: 'En Çok Açık Görev',
    sortLatency: 'Yanıt Süresi (ms)',
    colProject: 'Proje',
    colClient: 'Müşteri',
    colStatus: 'Durum',
    colUptime: 'Canlı Durum',
    colTasks: 'Görevler',
    colRenewal: 'Yenileme',
    colActions: 'Aksiyonlar',
    quickAddTaskPlaceholder: 'Seçili projeye hızlı görev ekle...',
    showCompleted: 'Tamamlananları göster',
    noOpenTasksTitle: 'Harika! Bekleyen görev yok',
    noOpenTasksDesc: 'Yukarıdan herhangi bir projeye saniyeler içinde yeni görev ekleyebilirsiniz.',
    noRenewalsTitle: 'Kayıtlı yenileme tarihi yok',
    noRenewalsDesc: 'Projelerin Takip & Detay ekranından domain, hosting veya ödeme tarihleri ekleyin.',
    renewalSafe: 'Güvende',
    renewalExpired: 'Gecikti',
    renewalUrgent: 'Acil',
    renewalSoon: 'Yaklaşıyor',
    editInfo: 'Düzenle',
  },
  en: {
    // Common
    all: 'All',
    add: 'Add',
    cancel: 'Cancel',
    delete: 'Delete',
    save: 'Save',
    settings: 'Settings',
    lock: 'Lock',
    setupPin: 'Set PIN',
    dashboard: 'Dashboard',
    projects: 'Projects',
    tasks: 'Tasks',
    quickSearch: 'Quick Search',

    // Dashboard
    liveCommandCenter: 'Live Command Center',
    dashboardTitleLead: 'Project Tracking',
    dashboardTitleAccent: 'Dashboard',
    dashboardSubtitle:
      'Live status of all your projects, upcoming renewals, and pending tasks in one view.',
    checkStatus: 'Check Status',
    checkingStatus: 'Checking...',
    addNewProject: 'New Project',
    totalProjects: 'Total Projects',
    onlineSites: 'Online Sites',
    pendingTasks: 'Pending Tasks',
    upcomingRenewals: 'Upcoming Renewals (30d)',
    activeCount: 'active',
    downCount: 'down',
    projectCount: 'projects',
    allDone: 'All clear',
    urgentCount: 'urgent',
    approaching: 'Soon',
    upToDate: 'Up to date',
    renewalBannerTitle: 'Upcoming Domain / Hosting / Payment Dates',
    viewDetails: 'View Details',
    searchProjectsPlaceholder: 'Search project, client or URL...',
    clearSearch: 'Clear search',
    allStatuses: 'All Statuses',
    noProjectsTitle: 'No projects added yet',
    noProjectsDesc:
      'Add your first project to open its admin panel in an isolated session and track tasks & renewal dates.',
    addFirstProject: 'Add First Project',
    noResultsTitle: 'No results found',
    noResultsDesc: 'No projects match the selected filters or search query.',
    resetFilters: 'Reset Filters',
    online: 'Online',
    unreachable: 'Unreachable',
    checking: 'Checking',
    openTasksSuffix: 'open tasks',
    lastAction: 'Last update',
    openAdminPanel: 'Open Admin',
    trackAndDetail: 'Track & Details',
    daysOverdue: (n: number) => `${n}d overdue`,
    daysToday: 'Today!',
    daysLeft: (n: number) => `${n}d left`,

    // Status labels
    statusLabels: {
      active: 'Active',
      development: 'In Dev',
      maintenance: 'Maintenance',
      paused: 'Paused',
      completed: 'Completed',
    } as Record<ProjectStatus, string>,

    // Sidebar
    sidebarSearchPlaceholder: 'Search project, group or note...',
    pinnedSection: 'Pinned',
    noProjectsSidebar: 'No projects yet.',
    noMatchesSidebar: 'No matching projects.',
    switchToDark: 'Switch to dark theme',
    switchToLight: 'Switch to light theme',

    // Settings
    themeAndLook: 'Theme & Appearance',
    languageLabel: 'Language / Dil',
    appLock: 'App Lock',
    backupTitle: 'Backup & Sync (JSON)',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
    systemTray: 'System Tray',
    closeToTrayLabel: 'Minimize to system tray when closing window',
    developerLabel: 'Developer',

    // Smart Dashboard v4
    tabProjects: 'Projects',
    tabTasksCenter: 'Tasks Center',
    tabRenewalsCenter: 'Renewals Calendar',
    viewGrid: 'Card View',
    viewTable: 'Table View',
    smartAll: 'All',
    smartDown: 'Down',
    smartRenewals: 'Expiring Soon',
    smartOpenTasks: 'With Tasks',
    sortDefault: 'Default Order',
    sortName: 'Name (A–Z)',
    sortRenewal: 'Nearest Renewal',
    sortTasks: 'Most Open Tasks',
    sortLatency: 'Response Time (ms)',
    colProject: 'Project',
    colClient: 'Client',
    colStatus: 'Status',
    colUptime: 'Live Status',
    colTasks: 'Tasks',
    colRenewal: 'Renewal',
    colActions: 'Actions',
    quickAddTaskPlaceholder: 'Quickly add a task to the selected project...',
    showCompleted: 'Show completed',
    noOpenTasksTitle: 'All clear! No pending tasks',
    noOpenTasksDesc: 'Add a new task to any project in seconds using the bar above.',
    noRenewalsTitle: 'No renewal dates recorded',
    noRenewalsDesc: 'Add domain, hosting, or payment dates inside any project’s Track & Details modal.',
    renewalSafe: 'Healthy',
    renewalExpired: 'Overdue',
    renewalUrgent: 'Urgent',
    renewalSoon: 'Soon',
    editInfo: 'Edit',
  },
} as const;

export type TranslationDict = (typeof TRANSLATIONS)['tr'] | (typeof TRANSLATIONS)['en'];

interface I18nContextValue {
  lang: Language;
  t: TranslationDict;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'tr',
  t: TRANSLATIONS.tr,
});

export function I18nProvider({ lang, children }: { lang: Language; children: ReactNode }) {
  const safeLang: Language = lang === 'en' ? 'en' : 'tr';
  return (
    <I18nContext.Provider value={{ lang: safeLang, t: TRANSLATIONS[safeLang] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
