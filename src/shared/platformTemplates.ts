export interface PlatformTemplate {
  id: string;
  label: string;
  defaultName: string;
  url: string;
  category: string;
  color: string;
  icon: string;
}

export const PLATFORM_TEMPLATES: PlatformTemplate[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    defaultName: 'Instagram — ',
    url: 'https://www.instagram.com/',
    category: 'Sosyal Medya',
    color: '#ec4899',
    icon: 'IG',
  },
  {
    id: 'meta-business',
    label: 'Meta Business',
    defaultName: 'Meta Business — ',
    url: 'https://business.facebook.com/',
    category: 'Sosyal Medya',
    color: '#3b82f6',
    icon: 'MB',
  },
  {
    id: 'google-ads',
    label: 'Google Ads',
    defaultName: 'Google Ads — ',
    url: 'https://ads.google.com/',
    category: 'Müşteri Projeleri',
    color: '#10b981',
    icon: 'GA',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    defaultName: 'TikTok — ',
    url: 'https://www.tiktok.com/tiktokstudio',
    category: 'Sosyal Medya',
    color: '#8b5cf6',
    icon: 'TT',
  },
  {
    id: 'wordpress',
    label: 'WordPress',
    defaultName: 'WordPress — ',
    url: 'https://site.com/wp-admin',
    category: 'Müşteri Projeleri',
    color: '#06b6d4',
    icon: 'WP',
  },
  {
    id: 'cpanel',
    label: 'cPanel',
    defaultName: 'cPanel — ',
    url: 'https://site.com:2083',
    category: 'Müşteri Projeleri',
    color: '#f59e0b',
    icon: 'cP',
  },
  {
    id: 'trendyol',
    label: 'Trendyol Satıcı',
    defaultName: 'Trendyol — ',
    url: 'https://partner.trendyol.com/',
    category: 'Müşteri Projeleri',
    color: '#ef4444',
    icon: 'TY',
  },
  {
    id: 'shopify',
    label: 'Shopify',
    defaultName: 'Shopify — ',
    url: 'https://admin.shopify.com/',
    category: 'Müşteri Projeleri',
    color: '#10b981',
    icon: 'SH',
  },
];
