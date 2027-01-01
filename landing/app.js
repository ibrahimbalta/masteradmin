const COPY = {
  tr: {
    navFeatures: 'Özellikler',
    navIntegrations: 'Entegrasyonlar',
    navSecurity: 'Güvenlik',
    navDownload: 'İndir',
    navPricing: 'Fiyatlandırma',
    ctaDownload: 'Ücretsiz İndir',
    ctaExplore: 'Özellikleri Keşfet',
    heroBadge: 'v3.5.0 Yayında · Proje Bazlı Proxy, Telegram Alarmları & 1-Tık Rapor',
    heroTitle:
      'Tüm Dijital Platformlarınız.<br /><span class="title-muted">Tek Bir Güçlü Yönetim Merkezi.</span>',
    heroLead:
      'WordPress, sosyal medya, reklam ve e-ticaret platformlarınızı tek bir merkezden güvenli, hızlı ve birbirinden izole oturumlarla yönetin.',
    heroTrustNote: '5 projeye kadar ücretsiz',
    pgTabDash: 'Pano',
    pgSearch: 'Hızlı Ara',
    pgGroupNav: 'ÇALIŞMA ALANI',
    pgGroupWeb: 'WEB & E-TİCARET',
    pgGroupSocial: 'SOSYAL & REKLAM',
    pgStageTitle: 'Ajans Komuta Merkezi',
    pgStageSub: '18 bağlı hesap · 4 izole oturum aktif · Son kontrol: 12 sn önce',
    pgKpi1: 'Toplam Panel',
    pgKpi2: 'Canlı Uptime',
    pgKpi3: 'Açık Görev',
    pgKpi4: 'Yenileme (30g)',
    pgIgDesc:
      'Diğer müşteri Instagram hesaplarından tamamen bağımsız Chromium oturumu. Çıkış yapmadan DM, Reels ve istatistik yönetimi.',
    pgIgDesc2:
      'Çoklu sosyal medya ve reklam hesapları için her oturuma ayrı HTTP/SOCKS5 proxy atayarak güvenli çalışın.',
    pgAdsDesc:
      'Temizlenmiş güncel Chrome kimliği sayesinde Google ve Meta hesapları sorunsuz açılır.',
    pgAdsDesc2:
      'Reklam hesap şifreleriniz Windows DPAPI veya macOS Keychain ile yerel olarak şifrelenir.',
    pgWpDesc:
      'Sekmeyi uyuttuğunuzda RAM anında boşalır; tekrar tıkladığınızda oturumunuz kapanmadan kaldığınız yerden devam edersiniz.',
    pgWpDesc2:
      'Canlı uptime, yapılan görevler ve domain/hosting durumunu tek tıkla müşteriye paylaşılabilir rapora dönüştürün.',
    pgHint: 'Yukarıdaki sekmelere veya ⌘K butonuna tıklayarak çalışma alanını canlı deneyimleyin.',
    intKicker: 'ENTEGRASYONLAR',
    intTitle: 'Tek Merkezden Yönetin',
    intSub:
      'Kullandığınız tüm web, sosyal medya, reklam, e-ticaret ve altyapı panelleri tek izole çalışma alanında bir araya gelir.',
    featKicker: 'TEMEL YETENEKLER',
    featTitle: 'Dijital Yönetimde Karmaşıklığı Ortadan Kaldırın.',
    f1Kicker: 'MERKEZİ YÖNETİM',
    f1Title: 'Birden fazla dijital platformu tek bir kontrol merkezinden yönetin.',
    f1Desc:
      'Tarayıcı profilleri, gizli sekmeler ve dağınık yer imleri arasında kaybolmayın. Hazır platform şablonlarıyla saniyeler içinde yeni web, sosyal medya veya reklam hesabı ekleyin; kart veya yüksek yoğunluklu tablo görünümüyle yönetin.',
    f2Kicker: 'İZOLE İŞLEM ALANLARI',
    f2Title: 'Her platform için güvenli ve birbirinden bağımsız oturumlar.',
    f2Desc:
      'Her proje kendi ayrı Chromium bölümünde yaşar; çerezler asla karışmaz. İsterseniz her hesaba özel HTTP/SOCKS5 proxy atayabilirsiniz.',
    f3Kicker: 'CANLI İZLEME & ALARMLAR',
    f3Title: 'Bağlantı durumlarını, yenilemeleri ve görevleri anlık takip edin.',
    f3Desc:
      'Bir müşteri sitesi erişilemez olduğunda veya domain bitişine 7 gün kaldığında Telegram ya da Webhook üzerinden anında bildirim alın.',
    f4Kicker: 'ÇOKLU CİHAZ & MÜŞTERİ RAPORU',
    f4Title: 'Windows, macOS ve Android desteğiyle her cihazda senkron kalın.',
    f4Desc:
      'Masaüstündeki proje listenizi, görevlerinizi ve yenileme takviminizi bulut senkronizasyon veya JSON yedeğiyle telefonunuza taşıyın; tek tıkla WhatsApp veya PDF müşteri raporu oluşturun.',
    secKicker: 'GÜVENLİK MİMARİSİ',
    secTitle: 'Güvenlik Bir Özellik Değil, Temelimizdir.',
    secLead:
      'Müşteri admin panelleri ve reklam hesapları en kritik varlıklarınızdır. MasterProAdmin yerel öncelikli çalışır; şifreleriniz ve oturum çerezleriniz asla sunucularımıza gönderilmez.',
    sp1Title: 'İzole Oturum Mimarisi',
    sp1Desc:
      'Her proje ayrı bir Chromium bölümünde çalışır; çerezler ve oturum verileri birbirine karışmaz.',
    sp2Title: 'İşletim Sistemi Düzeyinde Kasa (DPAPI & Keychain)',
    sp2Desc:
      'Kayıtlı panel giriş bilgileri Windows DPAPI veya macOS Keychain ile yalnızca cihazınızda şifrelenir.',
    sp3Title: 'Tuzlanmış scrypt PIN Kilidi',
    sp3Desc:
      'Ctrl+L / ⌘L kısayoluyla uygulamayı anında kilitleyin; açılışta PIN koruması zorunlu kılın.',
    sp4Title: 'Yalnızca Metadata Senkronizasyonu',
    sp4Desc:
      'Bulut eşitlemede sadece proje listesi, görevler ve yenileme tarihleri taşınır; şifreler cihazda kalır.',
    dlKicker: 'DOĞRUDAN İNDİR · v3.5.0',
    dlTitle: 'Her Cihazda, Tek Bir Yönetim Deneyimi.',
    dlSub:
      'Windows, macOS (Apple Silicon & Intel) ve Android için resmi kurulum dosyalarını tek tıkla indirin.',
    dlWinSetup: 'Windows Kurulum (.exe)',
    dlWinPortable: 'Windows Portable (.exe)',
    dlMacArm: 'Apple Silicon M1–M4 (.dmg)',
    dlMacIntel: 'Intel Mac (.dmg)',
    dlAndroid: 'Android Uygulaması (.apk)',
    dlAllReleases: 'Tüm Sürümler (GitHub)',
    priceKicker: 'FİYATLANDIRMA',
    priceTitle: 'Şeffaf planlar. Gizli ücret yok.',
    priceSub:
      '5 projeye kadar ücretsiz başlayın; sınırsız hesap, bulut senkronizasyon ve ekip yönetimi için yükseltin.',
    billMonthly: 'Aylık',
    billYearly: 'Yıllık',
    p1Name: 'Başlangıç',
    p1Desc: 'Bireysel kullanım ve deneme için.',
    perForever: '/ ücretsiz',
    perMonth: '/ ay',
    p1f1: '5 projeye kadar yerel yönetim',
    p1f2: 'İzole web & sosyal medya oturumları',
    p1f3: 'Windows, macOS ve Android uygulamaları',
    p1f4: 'JSON dışa / içe aktarma',
    p1Cta: 'Ücretsiz İndir',
    mostPopular: 'ÖNERİLEN',
    p2Desc: "Freelancer'lar ve sosyal medya uzmanları için.",
    p2f1: 'Sınırsız proje, web ve sosyal medya hesabı',
    p2f2: 'Bulut senkronizasyon (Win · Mac · Android)',
    p2f3: 'Proje bazlı Proxy + Telegram/Webhook alarmları',
    p2f4: '30g / 7g / 1g otomatik yenileme bildirimleri',
    p2f5: 'Tek tıkla WhatsApp & PDF müşteri raporu',
    p2Cta: 'Pro Erken Erişim Talep Et',
    p3Name: 'Ajans',
    p3Desc: 'Çoklu ekip üyesiyle çalışan dijital ajanslar için.',
    p3f1: 'Pro planındaki tüm özellikler',
    p3f2: '5 ekip üyesi ve rol bazlı yetkiler',
    p3f3: 'Ortak çalışma alanı ve proje paylaşımı',
    p3f4: 'Ajans markalı PDF müşteri raporları',
    p3f5: 'Öncelikli teknik destek',
    p3Cta: 'Ajans Erken Erişim',
    foundingTag: 'KURUCU PAKET · İLK 50 KULLANICI',
    foundingPay: 'KART VEYA IBAN',
    foundingTitle: 'Ömür Boyu Pro Lisans — Tek Seferlik Ödeme',
    foundingDesc:
      'Aylık abonelik ödemeden sınırsız web & sosyal medya hesabı, proje bazlı proxy, Telegram/Webhook çökme alarmları, tek tıkla WhatsApp & PDF müşteri raporu ve bulut senkronizasyon ömür boyu sizin olsun.',
    foundingOnce: 'tek sefer · ömür boyu',
    foundingCta: 'Kurucu Paketi Ayırt',
    faqTitle: 'Sık sorulan sorular',
    q1: 'Admin şifrelerim ve oturum çerezlerim buluta gönderiliyor mu?',
    a1: 'Hayır. Müşteri panellerine ait admin şifreleri ve açık oturum çerezleri asla sunucularımıza gönderilmez; yalnızca kendi cihazınızda Windows DPAPI veya macOS Keychain ile donanım düzeyinde şifrelenerek saklanır. Bulut senkronizasyonda yalnızca proje listesi, görevler ve yenileme tarihleri eşitlenir.',
    q2: 'Geliştirici veya sunucu yöneticileri şifrelerimi görebilir mi?',
    a2: 'Hayır. Müşteri paneli şifreleriniz cihazınızdan hiç çıkmaz. MasterProAdmin hesap giriş şifreniz ise Supabase Auth üzerinde endüstri standardı tek yönlü bcrypt algoritmasıyla özetlenir; veritabanı sahibi dahil hiç kimse şifrenizi okuyamaz.',
    q3: 'Sosyal medya ve reklam hesaplarını da izole yönetebilir miyim?',
    a3: 'Evet. Instagram, Meta Business Suite, TikTok Business, LinkedIn, Google Ads ve YouTube Studio dahil her hesap kendi ayrı Chromium oturumunda çalışır; çerezler asla birbirine karışmaz.',
    q4: 'Bilgisayardaki projelerimi Android telefona nasıl aktarırım?',
    a4: 'Bulut hesabınızla giriş yaparak tek tıkla Buluta Yükle / Buluttan İndir diyebilir veya bulut kullanmadan Ayarlar → JSON Dışa/İçe Aktar ile anında taşıyabilirsiniz.',
    q5: 'macOS veya Windows kurulumunda neden güvenlik uyarısı görebilirim?',
    a5: 'Açık beta sürümleri imzasız paketlenir. macOS\'ta uygulamayı Applications klasörüne taşıdıktan sonra sağ tık → Aç ile, Windows\'ta "Ek bilgi → Yine de çalıştır" adımıyla güvenle açabilirsiniz.',
    q6: 'Ücretsiz plan kalıcı mı, kredi kartı gerekiyor mu?',
    a6: 'Evet. 5 projeye kadar tüm temel masaüstü ve Android özellikleri kredi kartı gerekmeden kalıcı olarak ücretsizdir; istediğiniz zaman Pro veya Ajans planına geçebilirsiniz.',
    footerDesc:
      'Web, sosyal medya, reklam ve e-ticaret operasyonları için izole çoklu oturum yönetim merkezi.',
    fcProduct: 'Ürün',
    fcDownloads: 'İndir (v3.5.0)',
    fcConnect: 'Destek & Bağlantılar',
    fcAdmin: 'Yönetici Girişi',
    modalTitle: 'Pro & Ajans Erken Erişimi',
    modalSub: 'Bulut senkronizasyon, Telegram alarmları ve ekip paylaşımı için öncelikli davet alın.',
    fieldEmail: 'İş E-postası',
    fieldProjects: 'Yönettiğiniz aktif proje / hesap sayısı',
    modalSubmit: 'Davet Listesine Katıl',
    modalSuccess: 'Kaydınız alındı. Erken erişim açıldığında e-posta ile bilgilendireceğiz.',
  },
  en: {
    navFeatures: 'Features',
    navIntegrations: 'Integrations',
    navSecurity: 'Security',
    navDownload: 'Download',
    navPricing: 'Pricing',
    ctaDownload: 'Download Free',
    ctaExplore: 'Explore Features',
    heroBadge: 'v3.5.0 Live · Per-Project Proxy, Telegram Alerts & 1-Click Reports',
    heroTitle:
      'All Your Digital Platforms.<br /><span class="title-muted">One Powerful Command Center.</span>',
    heroLead:
      'Manage WordPress, social media, advertising, and e-commerce dashboards from one secure, fast, and session-isolated workspace.',
    heroTrustNote: 'Free up to 5 projects',
    pgTabDash: 'Dashboard',
    pgSearch: 'Quick Search',
    pgGroupNav: 'WORKSPACE',
    pgGroupWeb: 'WEB & E-COMMERCE',
    pgGroupSocial: 'SOCIAL & ADS',
    pgStageTitle: 'Agency Command Center',
    pgStageSub: '18 connected accounts · 4 isolated sessions active · Checked 12s ago',
    pgKpi1: 'Total Panels',
    pgKpi2: 'Live Uptime',
    pgKpi3: 'Open Tasks',
    pgKpi4: 'Renewals (30d)',
    pgIgDesc:
      'Completely isolated Chromium session from your other client Instagram accounts. Manage DMs, Reels, and analytics without logging out.',
    pgIgDesc2:
      'Assign dedicated HTTP/SOCKS5 proxies per account for clean, independent multi-account workflows.',
    pgAdsDesc:
      'Clean Chrome browser identity ensures Google Ads, Analytics, and Meta Business sign-ins run smoothly.',
    pgAdsDesc2:
      'Ad account credentials stay encrypted locally via Windows DPAPI or macOS Keychain.',
    pgWpDesc:
      'Suspend idle tabs to reclaim RAM instantly—resume right where you left off with sessions intact.',
    pgWpDesc2:
      'Turn live uptime, completed tasks, and domain/hosting status into a shareable WhatsApp or PDF client report in one click.',
    pgHint: 'Click any tab above or press ⌘K to explore the live workspace preview.',
    intKicker: 'INTEGRATIONS',
    intTitle: 'Manage From One Center',
    intSub:
      'All your web, social media, ad, e-commerce, and infrastructure dashboards live side by side in one isolated workspace.',
    featKicker: 'KEY CAPABILITIES',
    featTitle: 'Eliminate Complexity in Digital Operations.',
    f1Kicker: 'CENTRALIZED MANAGEMENT',
    f1Title: 'Manage multiple digital platforms from a single control center.',
    f1Desc:
      'Stop juggling browser profiles and incognito windows. Add new web, social, or ad accounts in seconds with platform templates and switch between Grid and high-density Table views.',
    f2Kicker: 'ISOLATED COMMAND EXECUTION',
    f2Title: 'Secure, independent session spaces for every platform.',
    f2Desc:
      'Every project runs in its own Chromium partition with zero cookie bleed. Assign a dedicated HTTP/SOCKS5 proxy to any account when needed.',
    f3Kicker: 'REAL-TIME MONITORING',
    f3Title: 'Track connection health, renewals, and tasks effortlessly.',
    f3Desc:
      'Receive instant Telegram or Webhook alerts the moment a client site goes down or a domain renewal approaches.',
    f4Kicker: 'CROSS-PLATFORM SUPPORT',
    f4Title: 'Work across Windows, macOS, and Android seamlessly.',
    f4Desc:
      'Sync your project list, tasks, and renewal calendar between desktop and Android via Cloud Sync or JSON backup, and generate 1-click WhatsApp or PDF client reports.',
    secKicker: 'SECURITY ARCHITECTURE',
    secTitle: 'Security Is Not a Feature. It Is Our Foundation.',
    secLead:
      'Client admin panels and ad accounts are mission-critical assets. MasterProAdmin is local-first—your passwords and session cookies never leave your device.',
    sp1Title: 'Isolated Session Architecture',
    sp1Desc:
      'Every project runs in a separate Chromium partition so cookies and login states never intersect.',
    sp2Title: 'OS-Native Credential Vault (DPAPI & Keychain)',
    sp2Desc:
      'Saved login credentials are encrypted strictly on your machine using Windows DPAPI or macOS Keychain.',
    sp3Title: 'Salted scrypt PIN Lock',
    sp3Desc:
      'Lock the entire workspace instantly with Ctrl+L / ⌘L or require a PIN on startup.',
    sp4Title: 'Metadata-Only Cloud Sync',
    sp4Desc:
      'Cloud sync only transfers project names, URLs, tasks, and renewal dates—credentials stay strictly local.',
    dlKicker: 'DIRECT DOWNLOAD · v3.5.0',
    dlTitle: 'One Management Experience on Every Device.',
    dlSub:
      'Download official installers for Windows, macOS (Apple Silicon & Intel), and Android in one click.',
    dlWinSetup: 'Windows Installer (.exe)',
    dlWinPortable: 'Windows Portable (.exe)',
    dlMacArm: 'Apple Silicon M1–M4 (.dmg)',
    dlMacIntel: 'Intel Mac (.dmg)',
    dlAndroid: 'Android App (.apk)',
    dlAllReleases: 'All Releases (GitHub)',
    priceKicker: 'PRICING',
    priceTitle: 'Transparent plans. No hidden fees.',
    priceSub:
      'Start free up to 5 projects; upgrade when you need unlimited accounts, cloud sync, and team workflows.',
    billMonthly: 'Monthly',
    billYearly: 'Yearly',
    p1Name: 'Starter',
    p1Desc: 'For individual use and evaluation.',
    perForever: '/ free',
    perMonth: '/ mo',
    p1f1: 'Local management up to 5 projects',
    p1f2: 'Isolated web & social media sessions',
    p1f3: 'Windows, macOS & Android apps',
    p1f4: 'JSON export & import backup',
    p1Cta: 'Download Free',
    mostPopular: 'RECOMMENDED',
    p2Desc: 'For freelancers and social media specialists.',
    p2f1: 'Unlimited web, social & ad accounts',
    p2f2: 'Cloud sync (Win · Mac · Android)',
    p2f3: 'Per-project Proxy + Telegram/Webhook alerts',
    p2f4: '30d / 7d / 1d automated renewal reminders',
    p2f5: '1-click WhatsApp & PDF client reports',
    p2Cta: 'Request Pro Early Access',
    p3Name: 'Agency',
    p3Desc: 'For digital agencies working as a team.',
    p3f1: 'Everything in Pro included',
    p3f2: '5 team seats with role permissions',
    p3f3: 'Shared workspace & project collaboration',
    p3f4: 'Agency-branded PDF client reports',
    p3f5: 'Priority technical support',
    p3Cta: 'Request Agency Access',
    foundingTag: 'FOUNDING DEAL · FIRST 50 USERS',
    foundingPay: 'CARD OR BANK TRANSFER',
    foundingTitle: 'Lifetime Pro License — One-Time Payment',
    foundingDesc:
      'Get unlimited web & social accounts, per-project proxy, Telegram/Webhook alerts, 1-click WhatsApp & PDF client reports, and cloud sync forever with no monthly fee.',
    foundingOnce: 'one-time · lifetime',
    foundingCta: 'Reserve Founding Deal',
    faqTitle: 'Frequently asked questions',
    q1: 'Are my admin passwords and session cookies ever uploaded to the cloud?',
    a1: 'No. Client admin passwords and active browser session cookies never leave your device—they stay encrypted locally via Windows DPAPI or macOS Keychain. Cloud sync only transfers your project list, tasks, and renewal dates.',
    q2: 'Can the developer or server admins see my passwords?',
    a2: 'No. Client panel credentials never leave your machine, and your MasterProAdmin account password is one-way hashed with bcrypt via Supabase Auth—nobody, including database administrators, can read it.',
    q3: 'Can I manage social media and ad accounts in isolated sessions?',
    a3: 'Yes. Instagram, Meta Business Suite, TikTok Business, LinkedIn, Google Ads, and YouTube Studio each run in their own isolated Chromium partition with zero cookie overlap.',
    q4: 'How do I transfer desktop projects to the Android app?',
    a4: 'Sign in with your cloud account to Push/Pull in one tap, or transfer offline anytime via Settings → JSON Export/Import.',
    q5: 'Why might macOS or Windows show an unsigned app prompt?',
    a5: 'Public beta builds are unsigned. On macOS drag MasterProAdmin to Applications then right-click → Open; on Windows click "More info → Run anyway".',
    q6: 'Is the Free plan permanent and does it require a credit card?',
    a6: 'Yes. Up to 5 projects on desktop and Android are permanently free with no credit card required; upgrade to Pro or Agency whenever you need more.',
    footerDesc:
      'Isolated multi-session command center for web, social media, ad, and e-commerce operations.',
    fcProduct: 'Product',
    fcDownloads: 'Download (v3.5.0)',
    fcConnect: 'Support & Links',
    fcAdmin: 'Admin Sign In',
    modalTitle: 'Pro & Agency Early Access',
    modalSub: 'Get priority access for cloud sync, Telegram alerts, and team workspaces.',
    fieldEmail: 'Work Email',
    fieldProjects: 'Active projects / accounts you manage',
    modalSubmit: 'Request Invite',
    modalSuccess: 'You are on the list. We will notify you as soon as early access opens.',
  },
};

let currentLang =
  localStorage.getItem('ma_lp_lang') || (navigator.language.startsWith('tr') ? 'tr' : 'en');
let currentBilling = 'monthly';

function updatePrices() {
  document.querySelectorAll('.amount').forEach((el) => {
    const key = `price${currentLang === 'tr' ? 'Tr' : 'En'}${currentBilling === 'monthly' ? 'M' : 'Y'}`;
    if (el.dataset[key]) el.textContent = el.dataset[key];
  });
}

function applyLang(lang) {
  currentLang = lang === 'en' ? 'en' : 'tr';
  localStorage.setItem('ma_lp_lang', currentLang);
  document.documentElement.lang = currentLang;

  const dict = COPY[currentLang];
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (dict[key]) el.innerHTML = dict[key];
  });
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });
  updatePrices();
}

// Language & Billing
document.querySelectorAll('.lang-btn').forEach((b) =>
  b.addEventListener('click', () => applyLang(b.dataset.lang)),
);
document.querySelectorAll('.bill-btn').forEach((b) =>
  b.addEventListener('click', () => {
    currentBilling = b.dataset.billing;
    document.querySelectorAll('.bill-btn').forEach((x) => x.classList.toggle('active', x === b));
    updatePrices();
  }),
);

// Interactive Hero Playground Tabs & Sidebar
function switchPlayground(target) {
  document.querySelectorAll('.pg-tab').forEach((t) => {
    const active = t.dataset.pg === target;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.pgs-row').forEach((r) => {
    r.classList.toggle('active', r.dataset.pg === target);
  });
  document.querySelectorAll('.pg-pane').forEach((p) => {
    p.classList.toggle('active', p.dataset.pgPane === target);
  });
}

document.querySelectorAll('[data-pg]').forEach((el) => {
  el.addEventListener('click', () => switchPlayground(el.dataset.pg));
});

// Live ⌘K Command Palette inside Playground
const pgOverlay = document.getElementById('pgCmdOverlay');
document.getElementById('pgCmdTrigger')?.addEventListener('click', () => {
  if (pgOverlay) pgOverlay.hidden = false;
});
document.getElementById('pgCmdClose')?.addEventListener('click', () => {
  if (pgOverlay) pgOverlay.hidden = true;
});
pgOverlay?.addEventListener('click', (e) => {
  if (e.target === pgOverlay) pgOverlay.hidden = true;
});
document.querySelectorAll('[data-pg-jump]').forEach((item) => {
  item.addEventListener('click', () => {
    switchPlayground(item.dataset.pgJump);
    if (pgOverlay) pgOverlay.hidden = true;
  });
});

// FAQ Accordion
document.querySelectorAll('.faq-trigger').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const item = trigger.closest('.faq-item');
    if (!item) return;
    const willOpen = !item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach((o) => {
      o.classList.remove('open');
      o.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
    });
    if (willOpen) {
      item.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });
});

// Mobile Drawer
const mobileBtn = document.getElementById('mobileMenuBtn');
const mobileDrawer = document.getElementById('mobileDrawer');
mobileBtn?.addEventListener('click', () => {
  if (!mobileDrawer) return;
  const open = mobileDrawer.hidden;
  mobileDrawer.hidden = !open;
  mobileBtn.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.drawer-link').forEach((l) =>
  l.addEventListener('click', () => {
    if (mobileDrawer) mobileDrawer.hidden = true;
    mobileBtn?.setAttribute('aria-expanded', 'false');
  }),
);

// Waitlist Modal (Supabase + Netlify Forms)
const modal = document.getElementById('waitlistModal');
const planInput = document.getElementById('waitlistPlanInput');
const feedback = document.getElementById('waitlistFeedback');

document.querySelectorAll('.js-waitlist').forEach((btn) => {
  btn.addEventListener('click', () => {
    const selectedPlan = btn.dataset.plan || 'Pro';
    if (planInput) planInput.value = selectedPlan;
    const titleEl = document.getElementById('modalTitle');
    const subEl = modal?.querySelector('.modal-sub');
    const isFounding = selectedPlan.toLowerCase().includes('founding');
    if (titleEl && subEl) {
      if (isFounding) {
        titleEl.textContent =
          currentLang === 'en'
            ? 'Founding Lifetime Pro ($49 once)'
            : 'Kurucu Paket — Ömür Boyu Pro (₺1.490)';
        subEl.textContent =
          currentLang === 'en'
            ? 'Limited to the first 50 users. Enter your email to receive Card or Bank Transfer activation details.'
            : 'İlk 50 kullanıcıya özel tek seferlik ömür boyu lisans. Kart veya IBAN ödeme bilgileri e-postanıza gönderilir.';
      } else {
        titleEl.textContent = COPY[currentLang].modalTitle;
        subEl.textContent = COPY[currentLang].modalSub;
      }
    }
    if (feedback) feedback.hidden = true;
    if (modal) modal.hidden = false;
  });
});
document.getElementById('closeWaitlistBtn')?.addEventListener('click', () => {
  if (modal) modal.hidden = true;
});
modal?.addEventListener('click', (e) => {
  if (e.target === modal) modal.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (modal && !modal.hidden) modal.hidden = true;
    if (pgOverlay && !pgOverlay.hidden) pgOverlay.hidden = true;
  }
});

const SUPABASE_URL = 'https://vssxqhzhjlxrzqrzdmea.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Vz06p0IAr1YDYp7pzpTmNw_mZVmC9PO';

document.getElementById('waitlistForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);
  const payload = {
    email: String(formData.get('email') || '').trim(),
    plan: String(formData.get('plan') || 'Pro'),
    project_count: String(formData.get('project_count') || '6-20'),
  };

  await Promise.allSettled([
    fetch(`${SUPABASE_URL}/rest/v1/waitlist_requests`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(payload),
    }),
    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(formData).toString(),
    }),
  ]);

  if (feedback) {
    feedback.textContent = COPY[currentLang].modalSuccess;
    feedback.hidden = false;
  }
  form.reset();
});

// Subtle Scroll Reveal
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 },
  );
  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
}

applyLang(currentLang);
