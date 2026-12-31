/// <reference types="vite/client" />
import { SupabaseCloudClient } from './supabaseSync';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://vssxqhzhjlxrzqrzdmea.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_Vz06p0IAr1YDYp7pzpTmNw_mZVmC9PO';

export const cloudClient = new SupabaseCloudClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const CHECKOUT_URLS = {
  pro: import.meta.env.VITE_CHECKOUT_PRO_URL || 'https://masteradmin-app.netlify.app/#pricing',
  agency: import.meta.env.VITE_CHECKOUT_AGENCY_URL || 'https://masteradmin-app.netlify.app/#pricing',
  founding:
    import.meta.env.VITE_CHECKOUT_FOUNDING_URL || 'https://masteradmin-app.netlify.app/#founding',
};
