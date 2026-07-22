import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Screen, Subtitle, TextField, Title } from '@/components/ui';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import type { Role } from '@/types';

export default function SignUp() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const role: Role = params.role === 'influencer' ? 'influencer' : 'client';

  const signUp = useAuth((s) => s.signUp);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    if (fullName.trim().length < 3) return setError('Please enter your full name.');
    if (isSupabaseConfigured) {
      if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Please enter a valid email.');
      if (password.length < 6) return setError('Password must be at least 6 characters.');
    }
    setLoading(true);
    const err = await signUp({ email: email.trim(), password, fullName: fullName.trim(), role });
    setLoading(false);
    if (err) setError(err);
    else router.replace('/');
  };

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} style={styles.back}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>

      <View style={styles.roleBadge}>
        <Ionicons
          name={role === 'client' ? 'briefcase' : 'star'}
          size={16}
          color={colors.primary}
        />
        <Text style={styles.roleBadgeText}>
          {role === 'client' ? 'Client account' : 'Influencer account'}
        </Text>
      </View>

      <Title>Create account</Title>
      <Subtitle>
        {role === 'client'
          ? 'Find verified influencers and promote your business safely.'
          : 'Set your own rates and get guaranteed payments for brand deals.'}
      </Subtitle>

      {!isSupabaseConfigured && (
        <View style={styles.demoNote}>
          <Ionicons name="flask" size={16} color={colors.warning} />
          <Text style={styles.demoNoteText}>
            Demo mode — backend not connected yet. Name is enough to explore the app.
          </Text>
        </View>
      )}

      <TextField
        label="Full name"
        placeholder="e.g. Ali Khan"
        value={fullName}
        onChangeText={setFullName}
        autoCapitalize="words"
      />
      <TextField
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextField
        label="Password"
        placeholder="Minimum 6 characters"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="Create account" onPress={submit} loading={loading} />

      <Pressable onPress={() => router.push('/(auth)/sign-in')} style={styles.link}>
        <Text style={styles.linkText}>
          Already have an account? <Text style={styles.linkAccent}>Sign in</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  roleBadgeText: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: font.small,
  },
  demoNote: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: spacing.sm + 2,
    borderRadius: radius.md,
  },
  demoNoteText: {
    flex: 1,
    fontSize: font.small,
    color: '#92400E',
  },
  error: {
    color: colors.danger,
    fontSize: font.small,
  },
  link: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  linkText: {
    fontSize: font.body,
    color: colors.textMuted,
  },
  linkAccent: {
    color: colors.primary,
    fontWeight: '700',
  },
});
