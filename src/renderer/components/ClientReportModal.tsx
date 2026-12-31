import { useMemo, useState } from 'react';
import { Check, Copy, FileText, MessageCircle, Printer, RotateCcw, Sparkles, X } from 'lucide-react';
import { getProjectRenewalAlerts } from '../../shared/tracking';
import type { AiTone, Project, UptimeResult } from '../../shared/types';

interface ClientReportModalProps {
  project: Project;
  uptime?: UptimeResult;
  onClose: () => void;
}

function formatDateTr(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function cleanWhatsappPhone(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    return `9${digits}`;
  }
  if (digits.length === 10 && digits.startsWith('5')) {
    return `90${digits}`;
  }
  return digits;
}

export function ClientReportModal({ project, uptime, onClose }: ClientReportModalProps) {
  const [copied, setCopied] = useState(false);
  const [tone, setTone] = useState<AiTone>('formal');
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const reportData = useMemo(() => {
    const today = new Date().toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const doneTasks = (project.tasks ?? []).filter((t) => t.done);
    const openTasks = (project.tasks ?? []).filter((t) => !t.done);
    const alerts = getProjectRenewalAlerts(project, 3650);
    const uptimeLabel =
      uptime?.status === 'up'
        ? `Çevrimiçi (${uptime.latencyMs ?? 0}ms)`
        : uptime?.status === 'down'
          ? 'Erişilemiyor'
          : 'Kontrol edilmedi';

    const lines: string[] = [
      `📊 *${project.name} — Durum & Bakım Raporu*`,
      `📅 Tarih: ${today}`,
      `🌐 Adres: ${project.url}`,
      ...(project.client?.name ? [`👤 Müşteri: ${project.client.name}`] : []),
      '',
      `🟢 *Canlı Durum:* ${uptimeLabel}`,
    ];

    if (project.renewals?.domainExpiry || project.renewals?.hostingExpiry || project.renewals?.paymentDue) {
      lines.push('', '📆 *Yenileme Takvimi:*');
      if (project.renewals.domainExpiry) {
        lines.push(`• Domain Bitiş: ${formatDateTr(project.renewals.domainExpiry)}`);
      }
      if (project.renewals.hostingExpiry) {
        lines.push(`• Hosting Bitiş: ${formatDateTr(project.renewals.hostingExpiry)}`);
      }
      if (project.renewals.paymentDue) {
        lines.push(`• Ödeme Tarihi: ${formatDateTr(project.renewals.paymentDue)}`);
      }
      if (project.renewals.feeNote) {
        lines.push(`• Ücret Notu: ${project.renewals.feeNote}`);
      }
    }

    if (doneTasks.length > 0) {
      lines.push('', `✅ *Tamamlanan İşler (${doneTasks.length}):*`);
      doneTasks.slice(0, 10).forEach((t) => lines.push(`• ${t.text}`));
    }

    if (openTasks.length > 0) {
      lines.push('', `⏳ *Devam Eden / Planlanan (${openTasks.length}):*`);
      openTasks.slice(0, 10).forEach((t) => lines.push(`• ${t.text}`));
    }

    if ((project.logs ?? []).length > 0) {
      lines.push('', '📝 *Son İşlemler:*');
      (project.logs ?? []).slice(0, 5).forEach((l) => {
        lines.push(`• ${formatDateTr(l.date)}: ${l.text}`);
      });
    }

    if (project.notes?.trim()) {
      lines.push('', `💬 *Not:* ${project.notes.trim()}`);
    }

    lines.push('', '_MasterAdmin ile oluşturuldu_');

    return {
      today,
      doneTasks,
      openTasks,
      alerts,
      uptimeLabel,
      whatsappText: lines.join('\n'),
    };
  }, [project, uptime]);

  const activeText = aiText ?? reportData.whatsappText;

  const handleGenerateAi = async () => {
    setAiError(null);
    setAiBusy(true);
    try {
      const res = await window.masterAdmin.ai.generateReport({ project, uptime, tone });
      if (res.ok && res.text) {
        setAiText(res.text);
      } else {
        setAiError(res.error || 'AI raporu oluşturulamadı.');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI isteği başarısız oldu.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleOpenWhatsApp = () => {
    const phone = cleanWhatsappPhone(project.client?.phone);
    const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
    const url = `${base}?text=${encodeURIComponent(activeText)}`;
    void window.masterAdmin.shell.openExternal(url);
  };

  const handlePrintPdf = () => {
    const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${project.name} — Müşteri Raporu</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; max-width: 780px; margin: 36px auto; padding: 0 24px; line-height: 1.55; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #0f766e; }
    h1 { margin: 4px 0 4px; font-size: 24px; }
    .meta { font-size: 13px; color: #475569; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
    .box { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; background: #f8fafc; }
    .box-lbl { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .box-val { font-size: 15px; font-weight: 700; margin-top: 4px; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #334155; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-top: 22px; }
    ul { padding-left: 18px; margin: 8px 0; }
    li { margin-bottom: 4px; font-size: 13.5px; }
    .foot { margin-top: 36px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11.5px; color: #94a3b8; display: flex; justify-content: space-between; }
    @media print { body { margin: 12px auto; } }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">MasterAdmin · Müşteri Durum Raporu</div>
      <h1>${project.name.replace(/</g, '&lt;')}</h1>
      <div class="meta">${project.url.replace(/</g, '&lt;')}${project.client?.name ? ` · Müşteri: ${project.client.name.replace(/</g, '&lt;')}` : ''}</div>
    </div>
    <div class="meta" style="text-align:right"><strong>Tarih</strong><br/>${reportData.today}</div>
  </div>
  <div class="grid">
    <div class="box"><div class="box-lbl">Canlı Durum</div><div class="box-val">${reportData.uptimeLabel}</div></div>
    <div class="box"><div class="box-lbl">Tamamlanan Görev</div><div class="box-val">${reportData.doneTasks.length} / ${(project.tasks ?? []).length}</div></div>
    <div class="box"><div class="box-lbl">Domain Bitiş</div><div class="box-val">${formatDateTr(project.renewals?.domainExpiry)}</div></div>
  </div>
  <h2>Yenileme & Hizmet Bilgileri</h2>
  <ul>
    <li><strong>Domain Bitiş:</strong> ${formatDateTr(project.renewals?.domainExpiry)}</li>
    <li><strong>Hosting Bitiş:</strong> ${formatDateTr(project.renewals?.hostingExpiry)}</li>
    <li><strong>Ödeme Tarihi:</strong> ${formatDateTr(project.renewals?.paymentDue)}</li>
    ${project.renewals?.feeNote ? `<li><strong>Ücret Notu:</strong> ${project.renewals.feeNote.replace(/</g, '&lt;')}</li>` : ''}
  </ul>
  ${reportData.doneTasks.length > 0 ? `<h2>Tamamlanan İşler</h2><ul>${reportData.doneTasks.map((t) => `<li>${t.text.replace(/</g, '&lt;')}</li>`).join('')}</ul>` : ''}
  ${reportData.openTasks.length > 0 ? `<h2>Planlanan / Açık İşler</h2><ul>${reportData.openTasks.map((t) => `<li>${t.text.replace(/</g, '&lt;')}</li>`).join('')}</ul>` : ''}
  ${(project.logs ?? []).length > 0 ? `<h2>Son İşlemler</h2><ul>${(project.logs ?? []).slice(0, 8).map((l) => `<li><strong>${formatDateTr(l.date)}:</strong> ${l.text.replace(/</g, '&lt;')}</li>`).join('')}</ul>` : ''}
  ${project.notes?.trim() ? `<h2>Notlar</h2><p style="font-size:13.5px">${project.notes.replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</p>` : ''}
  <div class="foot"><span>MasterAdmin Agency Workspace</span><span>${reportData.today}</span></div>
  <script>window.onload = () => { setTimeout(() => window.print(), 180); };</script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=860,height=900');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card report-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="cloud-modal-title">
            <FileText size={17} />
            <h3>Tek Tıkla Müşteri Raporu — {project.name}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="report-summary-chips">
          <div className="report-chip">
            <span>Canlı Durum</span>
            <strong>{reportData.uptimeLabel}</strong>
          </div>
          <div className="report-chip">
            <span>Görevler</span>
            <strong>
              {reportData.doneTasks.length} tamamlandı · {reportData.openTasks.length} açık
            </strong>
          </div>
          <div className="report-chip">
            <span>Domain</span>
            <strong>{formatDateTr(project.renewals?.domainExpiry)}</strong>
          </div>
        </div>

        <div className="ai-report-bar">
          <div className="ai-tone-pills" role="group" aria-label="AI Rapor Tonu">
            {(
              [
                ['formal', 'Resmi'],
                ['friendly', 'Samimi'],
                ['short', 'Kısa'],
                ['en', 'EN'],
              ] as [AiTone, string][]
            ).map(([tKey, tLabel]) => (
              <button
                key={tKey}
                type="button"
                className={`ai-tone-pill ${tone === tKey ? 'active' : ''}`}
                onClick={() => setTone(tKey)}
              >
                {tLabel}
              </button>
            ))}
          </div>
          <div className="ai-report-btns">
            {aiText && (
              <button
                type="button"
                className="btn-secondary btn-sm"
                title="Standart ham listeye dön"
                onClick={() => {
                  setAiText(null);
                  setAiError(null);
                }}
              >
                <RotateCcw size={12} />
                <span>Ham Liste</span>
              </button>
            )}
            <button
              type="button"
              className="btn-primary btn-sm"
              disabled={aiBusy}
              onClick={() => void handleGenerateAi()}
            >
              <Sparkles size={13} />
              <span>{aiBusy ? 'AI Yazıyor...' : 'AI ile Profesyonel Yaz'}</span>
            </button>
          </div>
        </div>

        {aiError && <div className="form-error" style={{ marginBottom: 10 }}>{aiError}</div>}

        <div className="form-field">
          <label>
            {aiText ? '✨ Gemini AI Profesyonel Müşteri Özeti (Düzenlenebilir)' : 'WhatsApp / E-posta Özet Önizlemesi'}
          </label>
          <textarea
            className="report-preview-box"
            value={activeText}
            onChange={(e) => setAiText(e.target.value)}
            rows={11}
          />
        </div>

        <div className="report-actions">
          <button type="button" className="btn-secondary" onClick={() => void handleCopy()}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Kopyalandı!' : "WhatsApp'a Kopyala"}</span>
          </button>
          <button type="button" className="btn-primary report-wa-btn" onClick={handleOpenWhatsApp}>
            <MessageCircle size={14} />
            <span>WhatsApp&apos;ta Gönder</span>
          </button>
          <button type="button" className="btn-secondary" onClick={handlePrintPdf}>
            <Printer size={14} />
            <span>PDF / Yazdır</span>
          </button>
        </div>
      </div>
    </div>
  );
}
