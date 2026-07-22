import { create } from 'zustand';

// Simple passcode gate for the MVP admin panel.
// PRODUCTION: replace with real admin auth (Supabase JWT admin claim +
// dedicated RLS policies) before public launch.
const ADMIN_CODE = process.env.EXPO_PUBLIC_ADMIN_CODE ?? 'admin123';

interface AdminState {
  unlocked: boolean;
  unlock: (code: string) => boolean;
  lock: () => void;
}

export const useAdmin = create<AdminState>((set) => ({
  unlocked: false,
  unlock: (code) => {
    const ok = code === ADMIN_CODE;
    if (ok) set({ unlocked: true });
    return ok;
  },
  lock: () => set({ unlocked: false }),
}));
