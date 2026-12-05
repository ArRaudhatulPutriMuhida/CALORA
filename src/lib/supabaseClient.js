import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const looksLikePlaceholder = (value) =>
    !value ||
    value.includes('your-project') ||
    value.includes('YOUR_') ||
    value.includes('xxx');

export const supabaseConfig = {
    url,
    hasUrl: Boolean(url && /^https?:\/\//i.test(url) && !looksLikePlaceholder(url)),
    hasAnonKey: Boolean(anonKey && anonKey.length > 30 && !looksLikePlaceholder(anonKey)),
};

export const isSupabaseConfigured =
    supabaseConfig.hasUrl && supabaseConfig.hasAnonKey;

export const supabase = isSupabaseConfigured
    ? createClient(url, anonKey, {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storageKey: 'calora-auth',
        },
        global: {
            headers: { 'x-application-name': 'calora' },
        },
    })
    : null;

export function requireSupabase() {
    if (!supabase) {
        throw new Error(
            'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY pada file .env, lalu restart dev server.'
        );
    }
    return supabase;
}
