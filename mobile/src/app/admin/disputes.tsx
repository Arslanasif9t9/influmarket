import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/screens';
import { Button, Card, PageHeader, Screen, Subtitle } from '@/components/ui';
import { adminListDisputes, adminResolveDispute } from '@/lib/repo';
import { colors, font, spacing } from '@/lib/theme';
import { SERVICE_TYPE_LABELS } from '@/types';

export default function AdminDisputes() {
  const queryClient = useQueryClient();

  const { data: disputes = [] } = useQuery({
    queryKey: ['admin-disputes'],
    queryFn: adminListDisputes,
  });

  const resolve = useMutation({
    mutationFn: ({ id, resolution }: { id: string; resolution: 'release' | 'refund' }) =>
      adminResolveDispute(id, resolution),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });

  return (
    <Screen scroll style={{ flexGrow: 1 }}>
      <PageHeader title="Disputes" />

      {disputes.length === 0 ? (
        <View style={{ flex: 1, minHeight: 400 }}>
          <EmptyState
            icon="checkmark-done-outline"
            title="No open disputes"
            message="Disputed orders will appear here for escrow resolution."
          />
        </View>
      ) : (
        disputes.map((o) => (
          <Card key={o.id}>
            <Text style={styles.title}>{o.service_title}</Text>
            <Text style={styles.meta}>
              {SERVICE_TYPE_LABELS[o.service_type]} · Rs {o.price.toLocaleString()} in escrow
            </Text>
            <Text style={styles.meta}>
              Client: {o.client_name} · Influencer: {o.influencer_name}
            </Text>

            <Text style={styles.label}>Client's brief:</Text>
            <Subtitle>{o.requirements || '—'}</Subtitle>

            <Text style={styles.label}>Delivery proof:</Text>
            {o.delivery_link ? (
              <View style={styles.proofRow}>
                <Ionicons name="link" size={14} color={colors.primary} />
                <Text style={styles.proofLink}>{o.delivery_link}</Text>
              </View>
            ) : (
              <Subtitle>No delivery submitted.</Subtitle>
            )}
            {o.delivery_note ? <Subtitle>{o.delivery_note}</Subtitle> : null}

            <View style={styles.actionsRow}>
              <Button
                title="Release to influencer"
                onPress={() => resolve.mutate({ id: o.id, resolution: 'release' })}
                style={{ flex: 1 }}
              />
              <Button
                title="Refund client"
                variant="outline"
                onPress={() => resolve.mutate({ id: o.id, resolution: 'refund' })}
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
  meta: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  label: {
    fontSize: font.small,
    color: colors.textMuted,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  proofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  proofLink: {
    flex: 1,
    fontSize: font.small,
    color: colors.primary,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
