import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/screens';
import { Button, Card, PageHeader, Screen, Subtitle } from '@/components/ui';
import { adminConfirmPayment, adminListPendingPayments } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';

export default function AdminPayments() {
  const queryClient = useQueryClient();

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: adminListPendingPayments,
  });

  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'confirm' | 'reject' }) =>
      adminConfirmPayment(id, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  return (
    <Screen scroll style={{ flexGrow: 1 }}>
      <PageHeader title="Payments" />
      <Subtitle>
        Confirm bank/wallet transfers to fund escrow. Check the amount matches before
        confirming.
      </Subtitle>

      {orders.length === 0 ? (
        <View style={{ flex: 1, minHeight: 350 }}>
          <EmptyState
            icon="card-outline"
            title="No pending payments"
            message="Orders awaiting manual payment confirmation will appear here."
          />
        </View>
      ) : (
        orders.map((o) => (
          <Card key={o.id}>
            <Text style={styles.title}>{o.service_title}</Text>
            <Text style={styles.amount}>
              Expected: Rs {(o.price + o.client_fee).toLocaleString()}
            </Text>
            <Text style={styles.meta}>
              Client: {o.client_name} · Influencer: {o.influencer_name} ·{' '}
              {new Date(o.created_at).toLocaleString()}
            </Text>
            {o.receipt_url ? (
              <Image source={{ uri: o.receipt_url }} style={styles.receipt} />
            ) : (
              <Subtitle>No receipt uploaded yet.</Subtitle>
            )}
            <View style={styles.actionsRow}>
              <Button
                title="Confirm payment ✓"
                onPress={() => decide.mutate({ id: o.id, decision: 'confirm' })}
                style={{ flex: 1 }}
                disabled={!o.receipt_url}
              />
              <Button
                title="Reject"
                variant="outline"
                onPress={() => decide.mutate({ id: o.id, decision: 'reject' })}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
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
  receipt: {
    height: 180,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
