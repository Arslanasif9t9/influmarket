import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/**
 * True once real Supabase credentials are set in .env.
 * Until then the app runs in DEMO mode (local-only fake auth) so the
 * whole UI can be tested in Expo Go without a backend.
 */
export const isSupabaseConfigured = supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

// NOTE: we do NOT use Supabase Auth (owner's requirement) — authentication
// is custom via the im_users table (see src/stores/auth.ts). The client is
// used purely as a database API, so session handling is disabled.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);
