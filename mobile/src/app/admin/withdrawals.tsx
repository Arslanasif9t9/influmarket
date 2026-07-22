import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/screens';
import { Button, Card, PageHeader, Screen } from '@/components/ui';
import { adminListWithdrawals, adminSetWithdrawalStatus } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import type { Withdrawal } from '@/types';

const METHOD_LABELS: Record<Withdrawal['method'], string> = {
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
  bank: 'Bank transfer',
};

export default function AdminWithdrawals() {
  const queryClient = useQueryClient();

  const { data: withdrawals = [] } = useQuery({
    queryKey: ['admin-withdrawals'],
    queryFn: adminListWithdrawals,
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'paid' | 'rejected' }) =>
      adminSetWithdrawalStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-withdrawals'] });
      queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });

  const pending = withdrawals.filter((w) => w.status === 'pending');
  const done = withdrawals.filter((w) => w.status !== 'pending');

  return (
    <Screen scroll style={{ flexGrow: 1 }}>
      <PageHeader title="Withdrawals" />

      {withdrawals.length === 0 && (
        <View style={{ flex: 1, minHeight: 400 }}>
          <EmptyState
            icon="cash-outline"
            title="No withdrawal requests"
            message="Influencer payout requests will appear here."
          />
        </View>
      )}

      {pending.length > 0 && <Text style={styles.sectionTitle}>Pending payout</Text>}
      {pending.map((w) => (
        <Card key={w.id}>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.amount}>Rs {w.amount.toLocaleString()}</Text>
              <Text style={styles.meta}>
                {METHOD_LABELS[w.method]} · {w.account_details}
              </Text>
              <Text style={styles.meta}>
                user: {w.user_id} · {new Date(w.created_at).toLocaleString()}
              </Text>
            </View>
          </View>
          <View style={styles.actionsRow}>
            <Button
              title="Mark paid ✓"
              onPress={() => setStatus.mutate({ id: w.id, status: 'paid' })}
              style={{ flex: 1 }}
            />
            <Button
              title="Reject"
              variant="outline"
              onPress={() => setStatus.mutate({ id: w.id, status: 'rejected' })}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ))}

      {done.length > 0 && <Text style={styles.sectionTitle}>History</Text>}
      {done.map((w) => (
        <Card key={w.id}>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.amount}>Rs {w.amount.toLocaleString()}</Text>
              <Text style={styles.meta}>
                {METHOD_LABELS[w.method]} · {w.account_details}
              </Text>
            </View>
            <View
              style={[
                styles.statusChip,
                { backgroundColor: w.status === 'paid' ? '#DCFCE7' : '#FEE2E2' },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: w.status === 'paid' ? '#166534' : '#991B1B' },
                ]}
              >
                {w.status}
              </Text>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  amount: {
    fontSize: font.h2,
    fontWeight: '800',
    color: colors.text,
  },
  meta: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statusChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
});
