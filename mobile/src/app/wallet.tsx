import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, PageHeader, Screen, Subtitle, TextField } from '@/components/ui';
import { createWithdrawal, getWallet, listWithdrawals, newId } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import type { Withdrawal, WithdrawalMethod } from '@/types';

const METHODS: { id: WithdrawalMethod; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'jazzcash', label: 'JazzCash', icon: 'phone-portrait' },
  { id: 'easypaisa', label: 'Easypaisa', icon: 'phone-portrait' },
  { id: 'bank', label: 'Bank transfer', icon: 'business' },
];

const MIN_WITHDRAWAL = 1_000;

export default function Wallet() {
  const queryClient = useQueryClient();
  const { profile } = useAuth();

  const { data: wallet } = useQuery({
    queryKey: ['wallet', profile?.id],
    queryFn: () => getWallet(profile!.id),
    enabled: !!profile,
  });
  const { data: withdrawals = [] } = useQuery({
    queryKey: ['withdrawals', profile?.id],
    queryFn: () => listWithdrawals(profile!.id),
    enabled: !!profile,
  });

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<WithdrawalMethod>('jazzcash');
  const [account, setAccount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const withdraw = useMutation({
    mutationFn: async () => {
      const w: Withdrawal = {
        id: newId('wd'),
        user_id: profile!.id,
        amount: Number(amount),
        method,
        account_details: account.trim(),
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      await createWithdrawal(w);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet', profile?.id] });
      queryClient.invalidateQueries({ queryKey: ['withdrawals', profile?.id] });
      setAmount('');
      setAccount('');
      setShowForm(false);
    },
  });

  if (!profile) return <Redirect href="/(auth)/welcome" />;
  if (profile.role !== 'influencer') return <Redirect href="/(client)" />;

  const submit = () => {
    setError(null);
    const amt = Number(amount);
    if (!amt || amt < MIN_WITHDRAWAL)
      return setError(`Minimum withdrawal is Rs ${MIN_WITHDRAWAL.toLocaleString()}.`);
    if (amt > (wallet?.available ?? 0)) return setError('Amount exceeds your available balance.');
    if (account.trim().length < 8)
      return setError('Please enter your full account/wallet number.');
    withdraw.mutate();
  };

  return (
    <Screen scroll>
      <PageHeader title="Wallet" />

      {/* Balance */}
      <Card style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available balance</Text>
        <Text style={styles.balanceValue}>
          Rs {(wallet?.available ?? 0).toLocaleString()}
        </Text>
        <View style={styles.balanceMetaRow}>
          <Text style={styles.balanceMeta}>
            Pending: Rs {(wallet?.pending ?? 0).toLocaleString()}
          </Text>
          <Text style={styles.balanceMeta}>
            Total earned: Rs {(wallet?.totalEarned ?? 0).toLocaleString()}
          </Text>
        </View>
      </Card>

      <Card style={styles.infoCard}>
        <Ionicons name="information-circle" size={18} color={colors.primary} />
        <Text style={styles.infoText}>
          Pending = earnings from orders still in progress or awaiting client approval. They
          move to Available when the order completes.
        </Text>
      </Card>

      {!showForm ? (
        <Button
          title="Withdraw funds"
          onPress={() => setShowForm(true)}
          disabled={(wallet?.available ?? 0) < MIN_WITHDRAWAL}
        />
      ) : (
        <>
          <Text style={styles.sectionTitle}>Withdraw</Text>
          <View style={styles.methods}>
            {METHODS.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => setMethod(m.id)}
                style={[styles.methodChip, method === m.id && styles.methodOn]}
              >
                <Ionicons
                  name={m.icon}
                  size={16}
                  color={method === m.id ? colors.primaryDark : colors.textMuted}
                />
                <Text style={[styles.methodText, method === m.id && styles.methodTextOn]}>
                  {m.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextField
            label="Amount (PKR)"
            placeholder={`Min Rs ${MIN_WITHDRAWAL.toLocaleString()}`}
            value={amount}
            onChangeText={(t) => setAmount(t.replace(/\D/g, ''))}
            keyboardType="number-pad"
          />
          <TextField
            label={method === 'bank' ? 'IBAN / account number' : 'Wallet number (03xx...)'}
            placeholder={method === 'bank' ? 'PK00XXXX0000000000000000' : '03001234567'}
            value={account}
            onChangeText={setAccount}
            autoCapitalize="characters"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button title="Request withdrawal" onPress={submit} loading={withdraw.isPending} />
          <Button title="Cancel" variant="ghost" onPress={() => setShowForm(false)} />
        </>
      )}

      {/* History */}
      <Text style={styles.sectionTitle}>Withdrawal history</Text>
      {withdrawals.length === 0 ? (
        <Card>
          <Subtitle>No withdrawals yet.</Subtitle>
        </Card>
      ) : (
        withdrawals.map((w) => (
          <Card key={w.id}>
            <View style={styles.wRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.wAmount}>Rs {w.amount.toLocaleString()}</Text>
                <Text style={styles.wMeta}>
                  {METHODS.find((m) => m.id === w.method)?.label} ·{' '}
                  {new Date(w.created_at).toLocaleDateString()}
                </Text>
              </View>
              <View
                style={[
                  styles.wStatus,
                  w.status === 'paid' && styles.wPaid,
                  w.status === 'rejected' && styles.wRejected,
                ]}
              >
                <Text
                  style={[
                    styles.wStatusText,
                    w.status === 'paid' && { color: '#166534' },
                    w.status === 'rejected' && { color: '#991B1B' },
                  ]}
                >
                  {w.status}
                </Text>
              </View>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balanceCard: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  balanceLabel: {
    fontSize: font.small,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  balanceValue: {
    fontSize: 36,
    fontWeight: '900',
    color: colors.white,
  },
  balanceMetaRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.xs,
  },
  balanceMeta: {
    fontSize: font.small,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: font.small,
    color: colors.textMuted,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  methods: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  methodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  methodOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  methodText: {
    fontSize: font.small,
    fontWeight: '600',
    color: colors.textMuted,
  },
  methodTextOn: {
    color: colors.primaryDark,
  },
  error: {
    color: colors.danger,
    fontSize: font.small,
  },
  wRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  wAmount: {
    fontSize: font.body,
    fontWeight: '800',
    color: colors.text,
  },
  wMeta: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  wStatus: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: '#FEF3C7',
  },
  wPaid: {
    backgroundColor: '#DCFCE7',
  },
  wRejected: {
    backgroundColor: '#FEE2E2',
  },
  wStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
    textTransform: 'capitalize',
  },
});
