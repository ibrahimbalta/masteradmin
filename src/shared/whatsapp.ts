export function cleanWhatsappPhone(raw?: string): string {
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

export function buildWhatsAppUrl(phoneRaw: string | undefined, message: string): string {
  const phone = cleanWhatsappPhone(phoneRaw);
  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}
