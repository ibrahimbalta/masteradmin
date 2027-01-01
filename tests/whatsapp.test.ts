import { describe, expect, it } from 'vitest';
import { buildWhatsAppUrl, cleanWhatsappPhone } from '../src/shared/whatsapp';

describe('whatsapp helpers', () => {
  it('normalizes Turkish mobile formats cleanly', () => {
    expect(cleanWhatsappPhone('0532 123 45 67')).toBe('905321234567');
    expect(cleanWhatsappPhone('532-123-45-67')).toBe('905321234567');
    expect(cleanWhatsappPhone('+90 532 123 45 67')).toBe('905321234567');
    expect(cleanWhatsappPhone('')).toBe('');
  });

  it('builds wa.me URL with encoded text', () => {
    const url = buildWhatsAppUrl('0532 111 22 33', 'Merhaba test');
    expect(url).toBe('https://wa.me/905321112233?text=Merhaba%20test');
  });
});
