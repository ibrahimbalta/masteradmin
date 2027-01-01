const COPY = {
  tr: {
    navFeatures: 'Özellikler',
    navIntegrations: 'Entegrasyonlar',
    navSecurity: 'Güvenlik',
    navDownload: 'İndir',
    navPricing: 'Fiyatlandırma',
    ctaDownload: 'Ücretsiz İndir',
    ctaExplore: 'Özellikleri Keşfet',
    heroBadge: 'v3.5.0 Yayında · Otomatik SSL/Domain, AI Rapor & Çalışan Modu',
    heroTitle:
      'Tüm Dijital Platformlarınız.<br /><span class="title-muted">Tek Bir Güçlü Yönetim Merkezi.</span>',
    heroLead:
      'WordPress, Instagram, Meta Business, Google Ads ve e-ticaret panellerinizi izole oturumlarla tek pencerede yönetin; SSL/domain yenilemelerini, tahsilatları ve AI müşteri raporlarını otomatikleştirin.',
    heroTrustNote: '5 projeye kadar ücretsiz',
    pgTabDash: 'Komuta Panosu',
    pgTabMrr: 'Tahsilat & Yenileme',
    pgTabAi: 'AI Müşteri Raporu',
    pgSearch: 'Hızlı Ara',
    pgGroupNav: 'ÇALIŞMA ALANI',
    pgGroupWeb: 'WEB & E-TİCARET',
    pgGroupSocial: 'SOSYAL & REKLAM',
    pgStageTitle: 'Ajans Komuta Merkezi',
    pgStageSub: '18 bağlı hesap · 4 izole oturum aktif · Otomatik SSL/RDAP açık',
    pgKpi1: 'Toplam Panel',
    pgKpi2: 'Canlı Uptime',
    pgKpi3: 'Aylık Gelir (MRR)',
    pgKpi4: 'SSL & Domain',
    pgMrrTitle: 'Ajans Tahsilat & Yenileme Takvimi',
    pgAiTitle: 'Gemini AI · 1-Tık Müşteri Raporu',
    pgAiSample:
      '"Merhaba Ayşe Hanım, kolaywebci.com siteniz bu ay %99.98 kesintisiz çalıştı (ort. 84ms). Planlanan 4 bakım görevinin tamamı eksiksiz tamamlandı, SSL sertifikanız 142 gün daha güncel. İyi çalışmalar dileriz."',
    pgIgBox1: 'Çerezler Asla Karışmaz',
    pgIgDesc:
      'Diğer müşteri Instagram ve Meta hesaplarından tamamen bağımsız Chromium oturumu. Çıkış yapmadan DM, Reels ve reklam yönetimi.',
    pgIgBox2: 'Proje Bazlı Proxy & Ekran Görüntüsü',
    pgIgDesc2:
      'Her hesaba ayrı HTTP/SOCKS5 proxy atayın; yaptığınız güncellemeyi Ctrl+Shift+S ile anında panoya kopyalayıp müşteriye gönderin.',
    pgHint: 'Yukarıdaki sekmelere veya ⌘K butonuna tıklayarak çalışma alanını canlı deneyimleyin.',
    intKicker: 'ENTEGRASYONLAR',
    intTitle: 'Tek Merkezden Yönetin',
    intSub:
      'Kullandığınız tüm web, sosyal medya, reklam, e-ticaret ve altyapı panelleri tek izole çalışma alanında bir araya gelir.',
    cmpKicker: 'NEDEN MASTERPROADMIN?',
    cmpTitle: 'Dağınık Sekmelerden Komuta Merkezine Geçin.',
    cmpSub:
      'Her gün onlarca müşteri paneli arasında oturum kapatıp açmak, şifre aramak ve yenileme takip etmek için saatler harcamayın.',
    cmpOldTag: 'ESKİ YÖNTEM',
    cmpOldTitle: 'Tarayıcı Profilleri + Excel Kaosu',
    cmpO1: '20+ açık Chrome sekmesi, karışan oturumlar ve sürekli çıkış yeme',
    cmpO2: "Not defterinde veya Excel'de duran güvensiz müşteri şifreleri",
    cmpO3: 'Çalışan ayrıldığında tüm Instagram ve WordPress şifrelerini değiştirme derdi',
    cmpO4: 'Süresi dolunca fark edilen SSL sertifikaları ve düşen müşteri siteleri',
    cmpO5: 'Ay sonu her müşteri için tek tek ekran görüntüsü alıp rapor yazma',
    cmpNewTag: 'MASTERPROADMIN v3.5',
    cmpNewTitle: 'Tek Pencere, Sıfır Karışıklık',
    cmpN1: 'Her proje için izole Chromium bölümü ve isteğe özel HTTP/SOCKS5 proxy',
    cmpN2: 'Windows DPAPI & macOS Keychain ile cihazda şifreli yerel kasa',
    cmpN3: 'Çalışan Modu: şifreleri gizle, sadece yetkili projelere erişim ver',
    cmpN4: 'Otomatik SSL + RDAP domain taraması ve anlık Telegram çökme alarmı',
    cmpN5: 'Tek tıkla Gemini AI müşteri raporu, MRR tahsilat özeti ve Ctrl+Shift+S görüntü',
    featKicker: 'v3.5.0 YETENEKLERİ',
    featTitle: 'Ajans ve Freelancer İş Akışı İçin Tasarlandı.',
    featSub:
      'Sadece oturum açma aracı değil; teknik izleme, yenileme takibi, tahsilat ve müşteri raporlaması tek çatı altında.',
    f1Kicker: 'İZOLE OTURUM & PROXY',
    f1Title: 'Ayrı Chromium Bölümü + Özel Proxy',
    f1Desc:
      'Her web, sosyal medya veya reklam hesabı kendi bağımsız bölümünde çalışır. Çoklu Instagram, TikTok ve Ads hesapları için proje bazlı HTTP/SOCKS5 proxy tanımlayın.',
    f2Kicker: 'OTOMATİK SSL & DOMAIN',
    f2Title: 'Sıfır Elle Girişle Bitiş Takvimi',
    f2Desc:
      "URL eklediğinizde TLS sertifikasının ve domainin (RDAP) bitiş tarihi otomatik okunur; 30g / 7g / 1g kala yenileme takviminde ve Telegram'da uyarır.",
    f3Kicker: 'TAHSİLAT & MRR',
    f3Title: 'Aylık Gelir Özeti & WhatsApp Hatırlatıcı',
    f3Desc:
      'Müşteri bakım ücretlerini ve ödeme günlerini takip edin. Geciken tahsilatları tek ekranda görün, kibar hazır metinle tek tıkla WhatsApp hatırlatması gönderin.',
    f4Kicker: 'GEMINI AI RAPOR',
    f4Title: '1-Tık AI Müşteri Raporu & PDF',
    f4Desc:
      'Canlı uptime, tamamlanan görevler ve yenileme durumunu kendi Gemini API anahtarınızla (BYOK) profesyonel müşteri raporuna dönüştürüp WhatsApp veya PDF olarak paylaşın.',
    f5Kicker: 'CANLI UPTIME & ALARM',
    f5Title: 'Telegram & Webhook Çökme Bildirimi',
    f5Desc:
      'Müşteri siteleriniz arka planda düzenli kontrol edilir. Bir site düştüğünde veya tekrar açıldığında telefonunuza anında Telegram / Slack / Discord bildirimi gelir.',
    f6Kicker: 'HIZLI İŞ AKIŞI & MOBİL',
    f6Title: 'Ctrl+Shift+S Ekran Görüntüsü & Senkron',
    f6Desc:
      'Aktif sekmenin temiz ekran görüntüsünü tek kısayolla panoya kopyalayın. Windows, macOS ve Android arasında projelerinizi bulut veya JSON ile senkron tutun.',
    secKicker: 'GÜVENLİK MİMARİSİ',
    secTitle: 'Güvenlik Bir Özellik Değil, Temelimizdir.',
    secLead:
      'Müşteri admin panelleri ve reklam hesapları en kritik varlıklarınızdır. MasterProAdmin yerel öncelikli çalışır; şifreleriniz, API anahtarlarınız ve oturum çerezleriniz asla sunucularımıza gönderilmez.',
    sp1Title: 'İşletim Sistemi Düzeyinde Kasa (DPAPI & Keychain)',
    sp1Desc:
      'Kayıtlı panel şifreleri, Gemini API anahtarı ve Telegram tokenı yalnızca cihazınızda donanım düzeyinde şifrelenir.',
    sp2Title: 'Şifre Göstermeden Çalışan Yetkisi (v3.5)',
    sp2Desc:
      "Çalışan Modu açıkken ekip üyesi sadece atanan projeleri görür; şifreler gizlenir, silme kapatılır ve mod çıkışı patron PIN'i ister.",
    sp3Title: 'Tuzlanmış scrypt PIN Kilidi',
    sp3Desc:
      'Ctrl+L / ⌘L kısayoluyla uygulamayı anında kilitleyin; açılışta PIN koruması zorunlu kılın.',
    sp4Title: 'Yalnızca Metadata Senkronizasyonu (RLS)',
    sp4Desc:
      'Bulut eşitlemede sadece proje listesi, görevler ve yenileme tarihleri taşınır; şifreler ve proxy bilgileri cihazda kalır.',
    ucKicker: 'KİMLER İÇİN?',
    ucTitle: 'Her Dijital Ekibin İş Akışına Uyum Sağlar.',
    uc1Title: 'Dijital Ajanslar',
    uc1Desc:
      'Onlarca müşteri paneli, çalışan şifresiz yetki modu, aylık MRR tahsilat takibi ve tek tıkla AI müşteri raporu.',
    uc2Title: 'Sosyal Medya Ekipleri',
    uc2Desc:
      'Instagram, Meta Business, TikTok ve LinkedIn hesaplarını ayrı çerez bölümleri ve özel proxy ile güvenle yönetin.',
    uc3Title: 'Freelancer Geliştiriciler',
    uc3Desc:
      'WordPress, cPanel ve Cloudflare panellerini tek merkezde toplayın; otomatik SSL ve domain bitiş uyarıları alın.',
    uc4Title: 'E-Ticaret Operasyonları',
    uc4Desc:
      'Shopify, Trendyol ve Google Ads mağazalarınızı 7/24 uptime izleme ve anlık Telegram bildirimleriyle koruyun.',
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
    p2f4: 'Otomatik SSL/Domain + 30g / 7g / 1g uyarıları',
    p2f5: 'Tek tıkla AI, WhatsApp & PDF müşteri raporu',
    p2Cta: 'Pro Erken Erişim Talep Et',
    p3Name: 'Ajans',
    p3Desc: 'Çoklu ekip üyesiyle çalışan dijital ajanslar için.',
    p3f1: 'Pro planındaki tüm özellikler',
    p3f2: 'Şifre gizli Çalışan Modu & 5 ekip üyesi',
    p3f3: 'Ortak çalışma alanı ve proje paylaşımı',
    p3f4: 'Ajans markalı PDF müşteri raporları',
    p3f5: 'Öncelikli teknik destek',
    p3Cta: 'Ajans Erken Erişim',
    foundingTag: 'KURUCU PAKET · İLK 50 KULLANICI',
    foundingPay: 'KART VEYA IBAN',
    foundingTitle: 'Ömür Boyu Pro Lisans — Tek Seferlik Ödeme',
    foundingDesc:
      'Aylık abonelik ödemeden sınırsız web & sosyal medya hesabı, proje bazlı proxy, Telegram/Webhook çökme alarmları, AI & PDF müşteri raporu ve bulut senkronizasyon ömür boyu sizin olsun.',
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
    fctaKicker: 'HEMEN BAŞLAYIN',
    fctaTitle: 'Tüm müşteri panellerinizi 2 dakikada tek merkezde toplayın.',
    fctaSub:
      'Kredi kartı gerekmeden Windows, macOS veya Android sürümünü indirin ve ilk 5 projenizi hemen yönetin.',
    footerDesc:
      'Web, sosyal medya, reklam ve e-ticaret operasyonları için izole çoklu oturum yönetim merkezi.',
    fcProduct: 'Ürün',
    fcDownloads: 'İndir (v3.5.0)',
    fcConnect: 'Destek & Bağlantılar',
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
    heroBadge: 'v3.5.0 Live · Auto SSL/Domain, AI Reports & Employee Mode',
    heroTitle:
      'All Your Digital Platforms.<br /><span class="title-muted">One Powerful Command Center.</span>',
    heroLead:
      'Manage WordPress, Instagram, Meta Business, Google Ads, and e-commerce panels in isolated sessions—automate SSL/domain renewals, agency MRR tracking, and 1-click AI client reports.',
    heroTrustNote: 'Free up to 5 projects',
    pgTabDash: 'Command Center',
    pgTabMrr: 'MRR & Renewals',
    pgTabAi: 'AI Client Report',
    pgSearch: 'Quick Search',
    pgGroupNav: 'WORKSPACE',
    pgGroupWeb: 'WEB & E-COMMERCE',
    pgGroupSocial: 'SOCIAL & ADS',
    pgStageTitle: 'Agency Command Center',
    pgStageSub: '18 connected accounts · 4 isolated sessions · Auto SSL/RDAP active',
    pgKpi1: 'Total Panels',
    pgKpi2: 'Live Uptime',
    pgKpi3: 'Monthly MRR',
    pgKpi4: 'SSL & Domain',
    pgMrrTitle: 'Agency Collections & Renewal Calendar',
    pgAiTitle: 'Gemini AI · 1-Click Client Report',
    pgAiSample:
      '"Hi Sarah, kolaywebci.com maintained 99.98% uptime this month (avg. 84ms). All 4 scheduled maintenance tasks are complete, and your SSL certificate remains valid for 142 days."',
    pgIgBox1: 'Zero Cookie Overlap',
    pgIgDesc:
      'Completely isolated Chromium session from other client Instagram and Meta accounts. Manage DMs, Reels, and ads without logging out.',
    pgIgBox2: 'Per-Project Proxy & Instant Screenshot',
    pgIgDesc2:
      'Assign dedicated HTTP/SOCKS5 proxies per account and copy clean tab screenshots to your clipboard with Ctrl+Shift+S.',
    pgHint: 'Click any tab above or press ⌘K to explore the live workspace preview.',
    intKicker: 'INTEGRATIONS',
    intTitle: 'Manage From One Center',
    intSub:
      'All your web, social media, ad, e-commerce, and infrastructure dashboards live side by side in one isolated workspace.',
    cmpKicker: 'WHY MASTERPROADMIN?',
    cmpTitle: 'Move From Tab Chaos to a Command Center.',
    cmpSub:
      'Stop wasting hours every week switching browser profiles, hunting for passwords, and manually checking domain expirations.',
    cmpOldTag: 'THE OLD WAY',
    cmpOldTitle: 'Browser Profiles + Spreadsheet Chaos',
    cmpO1: '20+ Chrome tabs, colliding cookies, and constant forced sign-outs',
    cmpO2: 'Insecure client credentials scattered across notes and spreadsheets',
    cmpO3: 'Rotating every Instagram & WordPress password whenever a teammate leaves',
    cmpO4: 'Expired SSL certificates and client downtime discovered too late',
    cmpO5: 'Manually taking screenshots and writing monthly client updates',
    cmpNewTag: 'MASTERPROADMIN v3.5',
    cmpNewTitle: 'One Window, Zero Friction',
    cmpN1: 'Isolated Chromium partition + optional HTTP/SOCKS5 proxy per project',
    cmpN2: 'OS-native encrypted vault via Windows DPAPI & macOS Keychain',
    cmpN3: 'Employee Mode: hide passwords and restrict access to assigned projects',
    cmpN4: 'Auto SSL + RDAP domain inspector with instant Telegram downtime alerts',
    cmpN5: '1-click Gemini AI client reports, MRR reminders & Ctrl+Shift+S capture',
    featKicker: 'v3.5.0 CAPABILITIES',
    featTitle: 'Built for Modern Agencies & Freelancers.',
    featSub:
      'More than a multi-session browser—uptime monitoring, renewals, collections, and AI reporting in one workspace.',
    f1Kicker: 'ISOLATED SESSIONS & PROXY',
    f1Title: 'Dedicated Chromium Partition + Proxy',
    f1Desc:
      'Every web, social, or ad account runs in its own isolated partition. Assign per-project HTTP/SOCKS5 proxies for multi-account safety.',
    f2Kicker: 'AUTO SSL & DOMAIN',
    f2Title: 'Zero-Manual-Entry Renewal Calendar',
    f2Desc:
      'Automatically reads TLS certificate and RDAP domain expiry dates when you add a URL, with 30d / 7d / 1d Telegram alerts.',
    f3Kicker: 'COLLECTIONS & MRR',
    f3Title: 'Monthly Revenue & WhatsApp Reminders',
    f3Desc:
      'Track client retainers and due dates in one strip. Spot overdue invoices and send polite 1-click WhatsApp reminders.',
    f4Kicker: 'GEMINI AI REPORTS',
    f4Title: '1-Click AI Client Report & PDF',
    f4Desc:
      'Turn live uptime, completed tasks, and renewal health into a polished client update using your own Gemini API key (BYOK).',
    f5Kicker: 'LIVE UPTIME & ALERTS',
    f5Title: 'Telegram & Webhook Downtime Alerts',
    f5Desc:
      'Monitor client websites continuously in the background and receive instant Telegram, Slack, or Discord alerts on outages.',
    f6Kicker: 'FAST WORKFLOW & MOBILE',
    f6Title: 'Ctrl+Shift+S Capture & Cross-Device Sync',
    f6Desc:
      'Copy any active tab screenshot to your clipboard in one shortcut, and sync projects across Windows, macOS, and Android.',
    secKicker: 'SECURITY ARCHITECTURE',
    secTitle: 'Security Is Not a Feature. It Is Our Foundation.',
    secLead:
      'Client admin panels and ad accounts are mission-critical assets. MasterProAdmin is local-first—your passwords, API keys, and session cookies never leave your device.',
    sp1Title: 'OS-Native Credential Vault (DPAPI & Keychain)',
    sp1Desc:
      'Saved logins, Gemini API keys, and Telegram tokens stay encrypted strictly on your machine via Windows DPAPI or macOS Keychain.',
    sp2Title: 'Password-Hidden Employee Mode (v3.5)',
    sp2Desc:
      'Teammates only see assigned projects with passwords hidden, deletion disabled, and owner PIN required to exit.',
    sp3Title: 'Salted scrypt PIN Lock',
    sp3Desc:
      'Lock the workspace instantly with Ctrl+L / ⌘L or require a PIN on startup.',
    sp4Title: 'Metadata-Only Cloud Sync (RLS)',
    sp4Desc:
      'Cloud sync only transfers project names, URLs, tasks, and renewal dates—credentials and proxy URLs remain strictly local.',
    ucKicker: 'WHO IS IT FOR?',
    ucTitle: 'Adapts to Every Digital Team Workflow.',
    uc1Title: 'Digital Agencies',
    uc1Desc:
      'Dozens of client panels, password-hidden employee access, monthly MRR tracking, and 1-click AI reports.',
    uc2Title: 'Social Media Teams',
    uc2Desc:
      'Run Instagram, Meta Business, TikTok, and LinkedIn accounts in isolated cookie partitions with dedicated proxies.',
    uc3Title: 'Freelance Developers',
    uc3Desc:
      'Centralize WordPress, cPanel, and Cloudflare logins with automatic SSL and domain expiry tracking.',
    uc4Title: 'E-Commerce Operations',
    uc4Desc:
      'Protect Shopify, Trendyol, and Google Ads storefronts with 24/7 uptime checks and instant Telegram alerts.',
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
    p2f4: 'Auto SSL/Domain + 30d / 7d / 1d reminders',
    p2f5: '1-click AI, WhatsApp & PDF client reports',
    p2Cta: 'Request Pro Early Access',
    p3Name: 'Agency',
    p3Desc: 'For digital agencies working as a team.',
    p3f1: 'Everything in Pro included',
    p3f2: 'Password-hidden Employee Mode & 5 team seats',
    p3f3: 'Shared workspace & project collaboration',
    p3f4: 'Agency-branded PDF client reports',
    p3f5: 'Priority technical support',
    p3Cta: 'Request Agency Access',
    foundingTag: 'FOUNDING DEAL · FIRST 50 USERS',
    foundingPay: 'CARD OR BANK TRANSFER',
    foundingTitle: 'Lifetime Pro License — One-Time Payment',
    foundingDesc:
      'Get unlimited web & social accounts, per-project proxy, Telegram/Webhook alerts, AI & PDF client reports, and cloud sync forever with no monthly fee.',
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
    fctaKicker: 'GET STARTED',
    fctaTitle: 'Bring all your client dashboards into one workspace in 2 minutes.',
    fctaSub:
      'Download for Windows, macOS, or Android with no credit card required and manage your first 5 projects free.',
    footerDesc:
      'Isolated multi-session command center for web, social media, ad, and e-commerce operations.',
    fcProduct: 'Product',
    fcDownloads: 'Download (v3.5.0)',
    fcConnect: 'Support & Links',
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
