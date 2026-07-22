import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { create } from 'zustand';

import { newId, seedDemoChat, seedDemoInfluencerOrders } from '@/lib/repo';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile, Role } from '@/types';

// CUSTOM AUTH (owner's requirement): no Supabase Auth.
// Users live in the prefixed im_users table; passwords are hashed
// app-side (SHA-256 + per-user salt) and the session is kept locally.
// PRODUCTION NOTE: move login/signup behind an Edge Function (bcrypt,
// rate limiting) before public launch — see LAUNCH.md Step 6.

const DEMO_KEY = 'influmarket.demo-profile';
const SESSION_KEY = 'influmarket.session';

interface DbUser {
  id: string;
  email: string;
  password_hash: string;
  salt: string;
  role: Role;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  status: 'active' | 'banned';
  created_at: string;
}

function toProfile(u: DbUser): Profile {
  return {
    id: u.id,
    role: u.role,
    full_name: u.full_name,
    email: u.email,
    phone: u.phone,
    avatar_url: u.avatar_url,
    created_at: u.created_at,
  };
}

async function hashPassword(password: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`,
  );
}

function randomSalt(): string {
  return Array.from(Crypto.getRandomBytes(16))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface SignUpArgs {
  email: string;
  password: string;
  fullName: string;
  role: Role;
}

interface AuthState {
  initialized: boolean;
  profile: Profile | null;
  /** Local-only fake session used when Supabase env vars are not set. */
  isDemo: boolean;
  init: () => Promise<void>;
  /** Returns an error message, or null on success. */
  signUp: (args: SignUpArgs) => Promise<string | null>;
  signIn: (args: { email: string; password: string }) => Promise<string | null>;
  signInDemo: (role: Role, fullName?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  initialized: false,
  profile: null,
  isDemo: false,

  init: async () => {
    if (get().initialized) return;

    const rawDemo = await AsyncStorage.getItem(DEMO_KEY);
    if (rawDemo) {
      const profile = JSON.parse(rawDemo) as Profile;
      if (profile.role === 'influencer') {
        await seedDemoInfluencerOrders(profile.id, profile.full_name);
        await seedDemoChat(profile.id, profile.full_name);
      }
      set({ profile, isDemo: true, initialized: true });
      return;
    }

    if (!isSupabaseConfigured) {
      set({ initialized: true });
      return;
    }

    const rawSession = await AsyncStorage.getItem(SESSION_KEY);
    if (!rawSession) {
      set({ initialized: true });
      return;
    }
    const stored = JSON.parse(rawSession) as Profile;
    // Verify the account still exists and isn't banned.
    const { data } = await supabase
      .from('im_users')
      .select('*')
      .eq('id', stored.id)
      .maybeSingle();
    const user = data as DbUser | null;
    if (!user || user.status === 'banned') {
      await AsyncStorage.removeItem(SESSION_KEY);
      set({ initialized: true });
      return;
    }
    set({ profile: toProfile(user), initialized: true });
  },

  signUp: async ({ email, password, fullName, role }) => {
    if (!isSupabaseConfigured) {
      await get().signInDemo(role, fullName);
      return null;
    }
    const normalized = email.trim().toLowerCase();

    const { data: existing } = await supabase
      .from('im_users')
      .select('id')
      .eq('email', normalized)
      .maybeSingle();
    if (existing) return 'An account with this email already exists.';

    const salt = randomSalt();
    const passwordHash = await hashPassword(password, salt);
    const user: DbUser = {
      id: newId('usr'),
      email: normalized,
      password_hash: passwordHash,
      salt,
      role,
      full_name: fullName,
      phone: null,
      avatar_url: null,
      status: 'active',
      created_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('im_users').insert(user);
    if (error) return error.message;

    const profile = toProfile(user);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(profile));
    set({ profile, isDemo: false });
    return null;
  },

  signIn: async ({ email, password }) => {
    if (!isSupabaseConfigured) {
      await get().signInDemo('client');
      return null;
    }
    const normalized = email.trim().toLowerCase();

    const { data } = await supabase
      .from('im_users')
      .select('*')
      .eq('email', normalized)
      .maybeSingle();
    const user = data as DbUser | null;
    if (!user) return 'Invalid email or password.';

    const attempt = await hashPassword(password, user.salt);
    if (attempt !== user.password_hash) return 'Invalid email or password.';
    if (user.status === 'banned') return 'This account has been suspended.';

    const profile = toProfile(user);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(profile));
    set({ profile, isDemo: false });
    return null;
  },

  signInDemo: async (role, fullName) => {
    const profile: Profile = {
      id: `demo-${role}`,
      role,
      full_name: fullName || (role === 'client' ? 'Demo Client' : 'Demo Influencer'),
      email: null,
      phone: null,
      avatar_url: null,
      created_at: new Date().toISOString(),
    };
    await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(profile));
    if (role === 'influencer') {
      await seedDemoInfluencerOrders(profile.id, profile.full_name);
      await seedDemoChat(profile.id, profile.full_name);
    }
    set({ profile, isDemo: true });
  },

  signOut: async () => {
    await AsyncStorage.removeItem(DEMO_KEY);
    await AsyncStorage.removeItem(SESSION_KEY);
    set({ profile: null, isDemo: false });
  },
}));
