import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Screen, Subtitle, TextField, Title } from '@/components/ui';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';

export default function SignIn() {
  const router = useRouter();
  const signIn = useAuth((s) => s.signIn);
  const signInDemo = useAuth((s) => s.signInDemo);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    setLoading(true);
    const err = await signIn({ email: email.trim(), password });
    setLoading(false);
    if (err) setError(err);
    else router.replace('/');
  };

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} style={styles.back}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>

      <Title>Welcome back</Title>
      <Subtitle>Sign in to continue.</Subtitle>

      {!isSupabaseConfigured && (
        <View style={styles.demoNote}>
          <Ionicons name="flask" size={16} color={colors.warning} />
          <Text style={styles.demoNoteText}>
            Demo mode — pick a role below to explore the app without a backend.
          </Text>
        </View>
      )}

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
        placeholder="Your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="Sign in" onPress={submit} loading={loading} />

      {!isSupabaseConfigured && (
        <View style={{ gap: spacing.sm }}>
          <Button
            title="Demo: enter as Client"
            variant="outline"
            onPress={async () => {
              await signInDemo('client');
              router.replace('/');
            }}
          />
          <Button
            title="Demo: enter as Influencer"
            variant="outline"
            onPress={async () => {
              await signInDemo('influencer');
              router.replace('/');
            }}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 40,
    height: 40,
    justifyContent: 'center',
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
});
