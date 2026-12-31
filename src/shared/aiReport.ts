import type { AiTone, Project, UptimeResult } from './types';

export interface AiReportResult {
  ok: boolean;
  text?: string;
  error?: string;
}

const TONE_INSTRUCTIONS: Record<AiTone, string> = {
  formal:
    'Türkçe, kurumsal, kibar ve güven veren bir yönetici özeti yaz. WhatsApp ve e-postada kolay okunacak şekilde kısa paragraflar ve birkaç düzenli madde kullan.',
  friendly:
    'Türkçe, samimi, sıcak ve profesyonel bir müşteri bilgilendirme mesajı yaz. Ajans yöneticisinin müşterisine doğrudan WhatsApp\'tan attığı doğal bir tonda olsun.',
  short:
    'Türkçe, en fazla 6-8 satırlık çok kısa, net ve vurucu bir WhatsApp durum özeti yaz. Gereksiz uzun cümleler kullanma.',
  en: 'Write a concise, polished, agency-grade executive client status update in clear professional English, ready to send via WhatsApp or email.',
};

export function buildClientReportPrompt(
  project: Project,
  uptime: UptimeResult | undefined,
  tone: AiTone,
): string {
  const today = new Date().toLocaleDateString(tone === 'en' ? 'en-US' : 'tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const doneTasks = (project.tasks ?? []).filter((t) => t.done).map((t) => t.text);
  const openTasks = (project.tasks ?? []).filter((t) => !t.done).map((t) => t.text);
  const recentLogs = (project.logs ?? []).slice(0, 6).map((l) => `${l.date.slice(0, 10)}: ${l.text}`);

  const uptimeStr =
    uptime?.status === 'up'
      ? `Online (${uptime.latencyMs ?? 0}ms)`
      : uptime?.status === 'down'
        ? 'Unreachable / Down'
        : 'Not checked';

  const context = [
    `Tarih: ${today}`,
    `Proje Adı: ${project.name}`,
    `URL: ${project.url}`,
    `Kategori: ${project.category}`,
    project.client?.name ? `Müşteri Adı: ${project.client.name}` : '',
    `Canlı Durum: ${uptimeStr}`,
    project.renewals?.domainExpiry ? `Domain Bitiş: ${project.renewals.domainExpiry}` : '',
    project.renewals?.hostingExpiry ? `Hosting Bitiş: ${project.renewals.hostingExpiry}` : '',
    project.renewals?.paymentDue ? `Ödeme Tarihi: ${project.renewals.paymentDue}` : '',
    project.renewals?.feeNote ? `Ücret Notu: ${project.renewals.feeNote}` : '',
    doneTasks.length ? `Tamamlanan Görevler: ${doneTasks.join(' | ')}` : 'Tamamlanan Görev: Yok',
    openTasks.length ? `Devam Eden Görevler: ${openTasks.join(' | ')}` : 'Açık Görev: Yok',
    recentLogs.length ? `Son İşlemler: ${recentLogs.join(' | ')}` : '',
    project.notes?.trim() ? `Notlar: ${project.notes.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return [
    'Sen bir dijital ajansın müşteri ilişkileri yöneticisisin.',
    'Aşağıdaki gerçek proje verilerine dayanarak müşteriye gönderilmeye hazır profesyonel bir durum raporu yaz.',
    'KURALLAR:',
    '- Sadece verilen verileri kullan, asla uydurma metrik veya yapılmamış iş ekleme.',
    '- Markdown başlık (#) veya kod bloğu kullanma; düz metin ve en fazla *kalın* vurgular kullan (WhatsApp uyumlu).',
    `- Ton: ${TONE_INSTRUCTIONS[tone] || TONE_INSTRUCTIONS.formal}`,
    '',
    'PROJE VERİLERİ:',
    context,
  ].join('\n');
}

export async function generateGeminiClientReport(
  apiKey: string | undefined,
  project: Project,
  uptime: UptimeResult | undefined,
  tone: AiTone,
): Promise<AiReportResult> {
  const key = (apiKey || '').trim();
  if (!key) {
    return {
      ok: false,
      error:
        'Gemini API Key kayıtlı değil. Ayarlar → Yapay Zeka (Gemini API Key) bölümünden ücretsiz anahtarınızı ekleyin.',
    };
  }

  const prompt = buildClientReportPrompt(project, uptime, tone);
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError = 'AI raporu oluşturulamadı.';

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 700,
            },
          }),
        },
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error?.message || `HTTP ${res.status}`;
        lastError = msg;
        if (res.status === 400 || res.status === 401 || res.status === 403) {
          return { ok: false, error: `API Key hatası: ${msg}` };
        }
        continue;
      }

      const text = data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('')
        .trim();

      if (text) {
        return { ok: true, text };
      }
      lastError = 'Model boş yanıt döndürdü.';
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Bağlantı hatası.';
    }
  }

  return { ok: false, error: lastError };
}
