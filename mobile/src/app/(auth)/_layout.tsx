import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/stores/auth';

export default function AuthLayout() {
  const { profile } = useAuth();

  // Already logged in → bounce to the right area.
  if (profile) {
    return <Redirect href={profile.role === 'client' ? '/(client)' : '/(influencer)'} />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
