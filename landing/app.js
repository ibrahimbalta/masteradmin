const COPY = {
  tr: {
    navShowcase: 'Ürün',
    navFeatures: 'Özellikler',
    navSecurity: 'Güvenlik',
    navDownload: 'İndir',
    navPricing: 'Fiyatlandırma',
    navFaq: 'SSS',
    ctaDownload: 'Ücretsiz İndir',
    ctaExplore: 'Özellikleri Keşfet',
    heroBadge: 'MasterAdmin v3.1.0 — Masaüstü & Mobil',
    dlKicker: 'DOĞRUDAN İNDİR · v3.1.0',
    dlTitle: 'Cihazınıza uygun sürümü tek tıkla indirin',
    dlSub: 'Tüm kurulum dosyaları doğrudan indirilir; ek hesap veya aracı sayfa gerekmez.',
    dlWinSetup: 'Windows Kurulum (.exe)',
    dlWinPortable: 'Windows Portable (.exe)',
    dlMacArm: 'Apple Silicon M1–M4 (.dmg)',
    dlMacIntel: 'Intel Mac (.dmg)',
    dlAndroid: 'Android Uygulaması (.apk)',
    dlAllReleases: 'Tüm Sürümler (GitHub)',
    heroTitle: 'Tüm Müşteri Panelleriniz.<br /><span class="title-accent">Tek Bir Güçlü Çalışma Alanında.</span>',
    heroLead:
      'Birden fazla müşteri panelini yönetin, web sitelerinin canlı durumunu izleyin, yenileme tarihlerini takip edin ve günlük operasyonlarınızı tek bir güvenli çalışma alanından organize edin.',
    trustNote: '5 projeye kadar ücretsiz · Yerel öncelikli gizlilik',
    uiTabDash: 'Pano',
    uiGroup1: 'KENDİ PROJELERİM',
    uiGroup2: 'MÜŞTERİ PROJELERİ',
    uiDashTitle: 'Proje Takip Panosu',
    uiDashSub: '15 proje izleniyor · Tüm oturumlar izole',
    uiNewProject: '+ Yeni Proje',
    uiKpi1: 'Toplam Proje',
    uiKpi2: 'Çevrimiçi',
    uiKpi3: 'Açık Görev',
    uiKpi4: 'Yenileme',
    uiAlertText: 'Domain yenileme: 2026-01-05 (5 gün kaldı)',
    uiOpenAdmin: 'Admin Paneli Aç',
    uiTrack: 'Takip',
    floatOnline: 'Çevrimiçi · Ort. 108ms',
    floatIsolated: 'İzole Oturum · OS Keychain',
    scKicker: 'ÜRÜN DENEYİMİ',
    scTitle: 'Gerçek bir masaüstü operasyon merkezi gibi tasarlandı',
    scSub:
      'Tarayıcı eklentisi değil; çoklu oturum, canlı durum izleme, yenileme takibi ve görev yönetimini birleştiren yerli performanslı bir uygulama.',
    scTab1: 'Proje Panosu & Uptime',
    scTab2: 'İzole Oturumlar & Split View',
    scTab3: 'Yenileme & Görev Takibi',
    sc1Title: 'Tüm müşteri projelerinizin anlık sağlık özeti',
    sc1Desc:
      'Proje kartlarında canlı HTTP yanıt süresi, müşteri adı, açık görev sayısı ve son yapılan işlem tek bakışta görünür. Kategoriye veya duruma göre saniyeler içinde filtreleyin.',
    sc1b1: 'Otomatik uptime & milisaniye gecikme ölçümü',
    sc1b2: 'Kategori hapları ve anlık arama filtresi',
    sc1b3: 'Tek tıkla admin paneli açma veya takip kartına geçme',
    sc2Title: '50 farklı admin panelinde çıkış yapmadan aynı anda çalışın',
    sc2Desc:
      'Her proje kendi Chromium çerez ve oturum bölümünde açılır. Bölünmüş ekran (Split View) ile iki müşteri panelini yan yana kullanın, boşta kalan sekmeleri uyutarak RAM tasarrufu sağlayın.',
    sc2b1: 'Proje başına izole persist:project-id oturum kutusu',
    sc2b2: 'Yan yana iki panel karşılaştırması için Split View',
    sc2b3: 'Oturumu koruyan tek tıkla sekme uyutma (RAM tasarrufu)',
    sc3Title: 'Unutulan domain yenilemeleri ve kaybolan müşteri notlarına son',
    sc3Desc:
      'Domain, hosting ve bakım ödeme tarihlerini proje kartında saklayın. Açık görevleri, müşteri telefon/e-posta bilgilerini ve yapılan işlem günlüğünü tek pencereden takip edin.',
    sc3b1: '30 gün önceden otomatik yenileme uyarı şeridi',
    sc3b2: 'Proje bazlı görev listesi ve tarihli işlem geçmişi',
    sc3b3: 'Tek tıkla kopyalanabilir müşteri iletişim & ücret bilgileri',
    featKicker: 'ÖZELLİKLER',
    featTitle: 'Günlük ajans operasyonları için gereken her şey',
    featSub: 'Gereksiz karmaşa olmadan, yalnızca işinizi hızlandıran altı çekirdek yetenek.',
    f1Title: 'İzole Chromium Oturumları',
    f1Desc: 'Her proje kendi ayrı çerez ve depolama bölümünde açılır; hesaplarınız asla çakışmaz.',
    f2Title: 'Canlı Uptime İzleme',
    f2Desc: 'Tüm sitelerin çevrimiçi durumunu ve milisaniye gecikmesini tek panodan anlık takip edin.',
    f3Title: 'Domain & Hosting Yenileme Takibi',
    f3Desc: 'Yaklaşan domain, hosting ve bakım ödeme tarihlerini 30 gün önceden uyarı şeridiyle görün.',
    f4Title: 'Görevler & Müşteri Yönetimi',
    f4Desc: 'Her projeye özel görev listesi, müşteri iletişim bilgileri ve tarihli işlem geçmişi tutun.',
    f5Title: 'Akıllı Komut Paleti',
    f5Desc: 'Ctrl+K / ⌘K ile projeler arasında anında arayın, klavyeden çıkmadan çalışın.',
    f6Title: 'Güvenli Yedekleme & Bulut Senkronizasyonu',
    f6Desc: 'Tek tıkla JSON yedekleyin; Pro planda Windows, macOS ve Android arasında şifreli senkronize edin.',
    secKicker: 'GÜVENLİK MİMARİSİ',
    secTitle: 'Hassas müşteri erişimleri için yerel öncelikli koruma',
    secSub:
      'Admin şifreleri düz metin olarak saklanmaz. MasterAdmin, işletim sisteminin yerleşik şifreleme katmanlarını ve proje bazlı oturum izolasyonunu kullanır.',
    sec1: 'Windows üzerinde kayıtlı admin bilgileri kullanıcı hesabınıza bağlı DPAPI katmanıyla şifrelenir.',
    sec2: 'macOS üzerinde şifreleme anahtarları doğrudan sistemin yerel Keychain kasası tarafından korunur.',
    sec3Title: 'İzole Proje Oturumları',
    sec3: 'Her müşteri paneli ayrı Chromium sandbox ve çerez bölümünde çalışır; oturum sızıntısı olmaz.',
    sec4Title: 'PIN Koruması',
    sec4: 'Tuzlanmış scrypt ile özetlenen PIN kilidiyle uygulamayı Ctrl+L / ⌘L ile anında kilitleyin.',
    sec5Title: 'AES-256-GCM Şifreli Bulut Senkronizasyonu',
    sec5: 'Pro ve Ajans planlarında isteğe bağlı bulut senkronizasyonu verileri cihazınızdan çıkmadan istemci tarafında AES-256-GCM ile şifreler.',
    priceKicker: 'FİYATLANDIRMA',
    priceTitle: 'Sade, şeffaf ve ölçeklenebilir planlar',
    priceSub: '5 projeye kadar ücretsiz başlayın; bulut senkronizasyon ve ekip özelliklerine hazır olduğunuzda geçin.',
    billMonthly: 'Aylık',
    billYearly: 'Yıllık',
    p1Name: 'Başlangıç',
    p1Desc: 'Bireysel kullanım ve değerlendirme için.',
    perForever: '/ ücretsiz',
    perMonth: '/ ay',
    p1f1: '5 projeye kadar yerel yönetim',
    p1f2: 'İzole oturumlar & PIN kilidi',
    p1f3: 'Windows, macOS ve Android uygulamaları',
    p1f4: 'JSON dışa / içe aktarma',
    p1Cta: 'Ücretsiz İndir',
    mostPopular: 'En Popüler',
    p2Desc: "Aktif müşteri portföyü yöneten freelancer'lar için.",
    p2f1: 'Sınırsız proje ve müşteri kaydı',
    p2f2: 'Şifreli bulut senkronizasyon (Win · Mac · Android)',
    p2f3: '7/24 arka plan uptime + Telegram & E-posta uyarısı',
    p2f4: '30g / 7g / 1g otomatik yenileme bildirimleri',
    p2f5: 'Aylık müşteri bakım PDF raporu',
    p2Cta: 'Pro Erken Erişim Talep Et',
    p3Name: 'Ajans',
    p3Desc: 'Çoklu ekip üyesiyle çalışan dijital ve yazılım ajansları için.',
    p3f1: 'Pro planındaki tüm özellikler',
    p3f2: '5 ekip üyesi ve rol bazlı erişim yetkisi',
    p3f3: 'Paylaşımlı şifreli kasa & ortak çalışma alanı',
    p3f4: 'Ajans logolu (white-label) PDF müşteri raporu',
    p3f5: 'Öncelikli teknik destek',
    p3Cta: 'Ajans Erken Erişim',
    faqKicker: 'SSS',
    faqTitle: 'Sık sorulan sorular',
    q1: 'Verilerim ve şifrelerim nerede saklanır?',
    a1: 'Başlangıç planında tüm proje verileri yalnızca kendi cihazınızda saklanır. Kayıtlı admin bilgileri Windows DPAPI veya macOS Keychain ile şifrelenir. Pro planda buluta yalnızca istemci tarafında AES-256-GCM ile şifrelenmiş veriler gönderilir.',
    q2: 'Bilgisayardaki projelerimi Android telefona aktarabilir miyim?',
    a2: 'Evet. Masaüstünde Ayarlar → Dışa Aktar ile aldığınız JSON dosyasını Android uygulamasındaki Ayarlar → İçe Aktar ekranından tek dokunuşla yükleyebilirsiniz. Pro planda bu senkronizasyon bulut üzerinden otomatik yapılır.',
    q3: 'Abonelik ödemeleri ve fatura süreci nasıl işler?',
    a3: 'Pro ve Ajans abonelikleri Lemon Squeezy üzerinden güvenle tahsil edilir ve vergi uyumlu faturanız e-posta adresinize otomatik olarak iletilir.',
    q4: 'macOS veya Windows kurulumunda güvenlik uyarısı görürsem ne yapmalıyım?',
    a4: "Açık beta sürümleri imzasız paketlenir. macOS'ta uygulamayı Applications klasörüne taşıdıktan sonra sağ tık → Aç ile, Windows'ta ise \"Ek bilgi → Yine de çalıştır\" seçeneğiyle güvenle açabilirsiniz.",
    footerDesc: 'Web ajansları ve yazılım ekipleri için geliştirilmiş çoklu oturum ve müşteri operasyon merkezi.',
    fcProduct: 'Ürün',
    fcDownloads: 'İndir',
    fcConnect: 'Bağlantılar',
    modalTitle: 'Pro & Ajans Erken Erişimi',
    modalSub: 'Bulut senkronizasyon, 7/24 çökme bildirimleri ve ekip paylaşımı açıldığında kurucu indirimiyle öncelikli davet alın.',
    fieldEmail: 'İş E-postası',
    fieldProjects: 'Yönettiğiniz aktif proje sayısı',
    modalSubmit: 'Davet Listesine Katıl',
    modalSuccess: 'Kaydınız alındı. Erken erişim açıldığında e-posta ile bilgilendireceğiz.',
  },
  en: {
    navShowcase: 'Product',
    navFeatures: 'Features',
    navSecurity: 'Security',
    navDownload: 'Download',
    navPricing: 'Pricing',
    navFaq: 'FAQ',
    ctaDownload: 'Download Free',
    ctaExplore: 'Explore Features',
    heroBadge: 'MasterAdmin v3.1.0 — Desktop & Mobile',
    dlKicker: 'DIRECT DOWNLOAD · v3.1.0',
    dlTitle: 'Download for your platform in one click',
    dlSub: 'Every installer downloads directly—no account or extra redirect required.',
    dlWinSetup: 'Windows Installer (.exe)',
    dlWinPortable: 'Windows Portable (.exe)',
    dlMacArm: 'Apple Silicon M1–M4 (.dmg)',
    dlMacIntel: 'Intel Mac (.dmg)',
    dlAndroid: 'Android App (.apk)',
    dlAllReleases: 'All Releases (GitHub)',
    heroTitle: 'All Your Client Admin Panels.<br /><span class="title-accent">One Powerful Workspace.</span>',
    heroLead:
      'Manage multiple client dashboards, monitor website uptime, track renewals and organize daily operations from one secure desktop workspace.',
    trustNote: 'Free up to 5 projects · Local-first privacy',
    uiTabDash: 'Dashboard',
    uiGroup1: 'INTERNAL PROJECTS',
    uiGroup2: 'CLIENT PROJECTS',
    uiDashTitle: 'Project Tracking Dashboard',
    uiDashSub: '15 projects monitored · All sessions isolated',
    uiNewProject: '+ New Project',
    uiKpi1: 'Total Projects',
    uiKpi2: 'Online',
    uiKpi3: 'Open Tasks',
    uiKpi4: 'Renewals',
    uiAlertText: 'Domain renewal: 2026-01-05 (5 days left)',
    uiOpenAdmin: 'Open Admin',
    uiTrack: 'Track',
    floatOnline: 'Online · Avg. 108ms',
    floatIsolated: 'Isolated Session · OS Keychain',
    scKicker: 'PRODUCT EXPERIENCE',
    scTitle: 'Engineered like a true desktop operations center',
    scSub:
      'Not a browser extension—a native-performance workspace combining isolated sessions, live uptime, renewals, and task tracking.',
    scTab1: 'Dashboard & Uptime',
    scTab2: 'Isolated Sessions & Split View',
    scTab3: 'Renewals & Tasks',
    sc1Title: 'Real-time health overview across every client project',
    sc1Desc:
      'See live HTTP latency, client names, open task counts, and recent updates at a glance. Filter by category or status in milliseconds.',
    sc1b1: 'Automatic uptime & millisecond latency measurement',
    sc1b2: 'Category pills and instant search filtering',
    sc1b3: 'One-click access to admin panels or tracking drawers',
    sc2Title: 'Stay signed into 50+ admin panels simultaneously',
    sc2Desc:
      'Every project runs in its own Chromium cookie partition. Use Split View to work across two panels side by side and suspend idle tabs to save RAM.',
    sc2b1: 'Dedicated persist:project-id session container per project',
    sc2b2: 'Side-by-side Split View for cross-panel workflows',
    sc2b3: 'One-click tab suspension that preserves login sessions',
    sc3Title: 'Never miss a client renewal or lose track of tasks',
    sc3Desc:
      'Store domain, hosting, and retainer due dates right inside each project alongside open tasks, client contacts, and dated activity logs.',
    sc3b1: 'Automated 30-day renewal alert strip on your dashboard',
    sc3b2: 'Per-project task checklists and timestamped activity logs',
    sc3b3: 'One-click copyable client contacts and fee notes',
    featKicker: 'FEATURES',
    featTitle: 'Everything needed for daily agency operations',
    featSub: 'Six focused capabilities built to speed up multi-client management without clutter.',
    f1Title: 'Isolated Chromium Sessions',
    f1Desc: 'Each project opens in its own cookie and storage partition so client logins never collide.',
    f2Title: 'Live Uptime Monitoring',
    f2Desc: 'Track online status and response latency in milliseconds across every site from one view.',
    f3Title: 'Domain & Hosting Renewal Tracking',
    f3Desc: 'Spot upcoming domain, hosting, and payment dates 30 days ahead with priority dashboard alerts.',
    f4Title: 'Tasks & Customer Management',
    f4Desc: 'Organize project checklists, client contact details, and dated maintenance logs in one place.',
    f5Title: 'Smart Command Palette',
    f5Desc: 'Search projects and trigger actions instantly with Ctrl+K / ⌘K without leaving the keyboard.',
    f6Title: 'Secure Backup & Cloud Sync',
    f6Desc: 'Export JSON backups in one click, or sync encrypted workspaces across Windows, macOS, and Android on Pro.',
    secKicker: 'SECURITY ARCHITECTURE',
    secTitle: 'Local-first protection for privileged client access',
    secSub:
      'Credentials are never stored in plaintext. MasterAdmin relies on OS-native encryption layers and strict per-project session isolation.',
    sec1: 'On Windows, stored credentials are encrypted via DPAPI bound to your local user profile.',
    sec2: 'On macOS, encryption keys are protected natively by the system Keychain.',
    sec3Title: 'Isolated Project Sessions',
    sec3: 'Every client panel runs inside its own Chromium sandbox and cookie partition with zero session bleed.',
    sec4Title: 'PIN Protection',
    sec4: 'Lock your workspace instantly with Ctrl+L / ⌘L using salted scrypt PIN hashing.',
    sec5Title: 'AES-256-GCM Encrypted Cloud Sync',
    sec5: 'Optional cloud synchronization on Pro and Agency encrypts payloads client-side with AES-256-GCM before upload.',
    priceKicker: 'PRICING',
    priceTitle: 'Simple, transparent plans that scale with you',
    priceSub: 'Start free for up to 5 projects; upgrade whenever you need cloud sync and team features.',
    billMonthly: 'Monthly',
    billYearly: 'Yearly',
    p1Name: 'Starter',
    p1Desc: 'For solo use and evaluation.',
    perForever: '/ free',
    perMonth: '/ mo',
    p1f1: 'Local management up to 5 projects',
    p1f2: 'Isolated sessions & PIN lock',
    p1f3: 'Windows, macOS & Android apps',
    p1f4: 'JSON export & import backup',
    p1Cta: 'Download Free',
    mostPopular: 'Most Popular',
    p2Desc: 'For freelancers managing active client portfolios.',
    p2f1: 'Unlimited projects and clients',
    p2f2: 'Encrypted cloud sync (Win · Mac · Android)',
    p2f3: '24/7 uptime monitoring + Telegram & email alerts',
    p2f4: '30d / 7d / 1d automated renewal notifications',
    p2f5: 'Monthly client maintenance PDF reports',
    p2Cta: 'Request Pro Early Access',
    p3Name: 'Agency',
    p3Desc: 'For digital and software teams collaborating across clients.',
    p3f1: 'Everything in Pro included',
    p3f2: '5 team seats with role-based permissions',
    p3f3: 'Shared encrypted vault & team workspace',
    p3f4: 'White-label PDF client reports',
    p3f5: 'Priority technical support',
    p3Cta: 'Request Agency Access',
    faqKicker: 'FAQ',
    faqTitle: 'Frequently asked questions',
    q1: 'Where are my data and credentials stored?',
    a1: 'On Starter, all project data remains strictly on your device and credentials are encrypted using Windows DPAPI or macOS Keychain. On Pro, only client-side AES-256-GCM encrypted payloads are synced.',
    q2: 'Can I transfer desktop projects to the Android app?',
    a2: 'Yes. Export a JSON backup from desktop Settings and import it in one tap on Android. Pro keeps all your devices synced automatically.',
    q3: 'How do payments and invoicing work?',
    a3: 'Pro and Agency subscriptions are processed securely via Lemon Squeezy with automated tax-compliant invoices sent directly to your email.',
    q4: 'What if macOS or Windows shows an unsigned app warning?',
    a4: 'Public beta builds are unsigned. On macOS drag MasterAdmin to Applications then right-click → Open; on Windows click "More info → Run anyway".',
    footerDesc: 'Multi-session admin browser and client operations workspace built for web agencies and software teams.',
    fcProduct: 'Product',
    fcDownloads: 'Download',
    fcConnect: 'Links',
    modalTitle: 'Pro & Agency Early Access',
    modalSub: 'Get priority access and a founding-member discount when cloud sync and 24/7 alerts launch.',
    fieldEmail: 'Work Email',
    fieldProjects: 'Active projects you manage',
    modalSubmit: 'Request Invite',
    modalSuccess: 'You are on the list. We will reach out as soon as early access opens.',
  },
};

let currentLang = localStorage.getItem('ma_lp_lang') || (navigator.language.startsWith('tr') ? 'tr' : 'en');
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

// Language toggles (header + footer synced)
document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyLang(btn.dataset.lang));
});

// Billing toggle
document.querySelectorAll('.bill-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentBilling = btn.dataset.billing;
    document.querySelectorAll('.bill-btn').forEach((b) => b.classList.toggle('active', b === btn));
    updatePrices();
  });
});

// Interactive Showcase Tabs
document.querySelectorAll('.sc-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.sc;
    document.querySelectorAll('.sc-tab').forEach((t) => {
      const isActive = t === tab;
      t.classList.toggle('active', isActive);
      t.setAttribute('aria-selected', String(isActive));
    });
    document.querySelectorAll('.sc-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.dataset.scPanel === target);
    });
  });
});

// Smooth FAQ Accordion
document.querySelectorAll('.faq-trigger').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const item = trigger.closest('.faq-item');
    if (!item) return;
    const willOpen = !item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach((other) => {
      other.classList.remove('open');
      other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
    });
    if (willOpen) {
      item.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });
});

// Mobile Drawer Navigation
const mobileBtn = document.getElementById('mobileMenuBtn');
const mobileDrawer = document.getElementById('mobileDrawer');
mobileBtn?.addEventListener('click', () => {
  if (!mobileDrawer) return;
  const open = mobileDrawer.hidden;
  mobileDrawer.hidden = !open;
  mobileBtn.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.drawer-link').forEach((link) => {
  link.addEventListener('click', () => {
    if (mobileDrawer) mobileDrawer.hidden = true;
    mobileBtn?.setAttribute('aria-expanded', 'false');
  });
});

// Waitlist Modal (Netlify Forms preserved)
const modal = document.getElementById('waitlistModal');
const planInput = document.getElementById('waitlistPlanInput');
const feedback = document.getElementById('waitlistFeedback');

function openModal(plan) {
  if (planInput && plan) planInput.value = plan;
  if (feedback) feedback.hidden = true;
  if (modal) modal.hidden = false;
}

document.querySelectorAll('.js-waitlist').forEach((btn) => {
  btn.addEventListener('click', () => openModal(btn.dataset.plan));
});
document.getElementById('closeWaitlistBtn')?.addEventListener('click', () => {
  if (modal) modal.hidden = true;
});
modal?.addEventListener('click', (e) => {
  if (e.target === modal) modal.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal && !modal.hidden) modal.hidden = true;
});

document.getElementById('waitlistForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString(),
    });
  } catch {
    // Allow local preview
  }
  if (feedback) {
    feedback.textContent = COPY[currentLang].modalSuccess;
    feedback.hidden = false;
  }
  form.reset();
});

// Lightweight Scroll Reveal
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
