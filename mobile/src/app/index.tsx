import { Redirect } from 'expo-router';

import { useAuth } from '@/stores/auth';

/** Entry gate: route users to auth or their role-specific area. */
export default function Index() {
  const { profile } = useAuth();

  if (!profile) return <Redirect href="/(auth)/welcome" />;

  return profile.role === 'client' ? (
    <Redirect href="/(client)" />
  ) : (
    <Redirect href="/(influencer)" />
  );
}
