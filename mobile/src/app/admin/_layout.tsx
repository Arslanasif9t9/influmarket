import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button, PageHeader, Screen, Subtitle, TextField } from '@/components/ui';
import { colors, font } from '@/lib/theme';
import { useAdmin } from '@/stores/admin';

export default function AdminLayout() {
  const { unlocked, unlock } = useAdmin();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!unlocked) {
    return (
      <Screen scroll>
        <PageHeader title="Admin access" />
        <Subtitle>
          This area is for the InfluMarket team only — verification approvals, payouts,
          disputes and chat moderation.
        </Subtitle>
        <TextField
          label="Admin passcode"
          placeholder="Enter passcode"
          value={code}
          onChangeText={setCode}
          secureTextEntry
          autoCapitalize="none"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button
          title="Unlock"
          onPress={() => {
            setError(null);
            if (!unlock(code)) setError('Wrong passcode.');
          }}
        />
        {(process.env.EXPO_PUBLIC_ADMIN_CODE ?? 'admin123') === 'admin123' && (
          <Text style={styles.hint}>Demo passcode: admin123</Text>
        )}
      </Screen>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  error: {
    color: colors.danger,
    fontSize: font.small,
  },
  hint: {
    fontSize: font.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
