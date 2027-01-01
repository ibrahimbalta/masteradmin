import type { NotificationSettings } from '../shared/types';

export interface NotificationResult {
  ok: boolean;
  message: string;
}

export async function sendAlertNotification(
  settings: NotificationSettings | undefined,
  title: string,
  body: string,
): Promise<NotificationResult> {
  if (!settings) {
    return { ok: false, message: 'Bildirim ayarları yapılandırılmamış.' };
  }

  const token = (settings.telegramBotToken || '').trim();
  const chatId = (settings.telegramChatId || '').trim();
  const webhookUrl = (settings.webhookUrl || '').trim();

  if (!token && !webhookUrl) {
    return { ok: false, message: 'Telegram Bot Token veya Webhook URL girilmemiş.' };
  }

  const fullText = `${title}\n${body}`;
  const delivered: string[] = [];
  const errors: string[] = [];

  if (token && chatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: fullText,
          disable_web_page_preview: true,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        errors.push(`Telegram: ${errData?.description || res.status}`);
      } else {
        delivered.push('Telegram');
      }
    } catch (err) {
      errors.push(`Telegram: ${err instanceof Error ? err.message : 'bağlantı hatası'}`);
    }
  } else if (token && !chatId) {
    errors.push('Telegram Chat ID eksik.');
  }

  if (webhookUrl) {
    try {
      const parsed = new URL(webhookUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.push('Webhook URL http:// veya https:// olmalıdır.');
      } else {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            text: fullText,
            content: fullText,
            source: 'MasterProAdmin',
            timestamp: new Date().toISOString(),
          }),
        });
        if (!res.ok) {
          errors.push(`Webhook: HTTP ${res.status}`);
        } else {
          delivered.push('Webhook');
        }
      }
    } catch (err) {
      errors.push(`Webhook: ${err instanceof Error ? err.message : 'bağlantı hatası'}`);
    }
  }

  if (delivered.length > 0 && errors.length === 0) {
    return { ok: true, message: `Bildirim gönderildi (${delivered.join(' + ')}).` };
  }
  if (delivered.length > 0) {
    return { ok: true, message: `${delivered.join(' + ')} gönderildi. Hata: ${errors.join('; ')}` };
  }
  return { ok: false, message: errors.join(' | ') || 'Bildirim gönderilemedi.' };
}
