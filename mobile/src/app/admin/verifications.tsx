import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/screens';
import { Button, Card, PageHeader, Screen, Subtitle } from '@/components/ui';
import { adminListVerifications, adminSetVerification } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { formatFollowers } from '@/types';

export default function AdminVerifications() {
  const queryClient = useQueryClient();

  const { data: entries = [] } = useQuery({
    queryKey: ['admin-verifications'],
    queryFn: adminListVerifications,
  });

  const setStatus = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: 'verified' | 'rejected' }) =>
      adminSetVerification(userId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-verifications'] });
      queryClient.invalidateQueries({ queryKey: ['inf-details'] });
    },
  });

  const pending = entries.filter((e) => e.details.verification_status === 'pending');
  const others = entries.filter((e) => e.details.verification_status !== 'pending');

  return (
    <Screen scroll style={{ flexGrow: 1 }}>
      <PageHeader title="Verifications" />

      {entries.length === 0 && (
        <View style={{ flex: 1, minHeight: 400 }}>
          <EmptyState
            icon="shield-checkmark-outline"
            title="No submissions"
            message="Influencer verification submissions will appear here."
          />
        </View>
      )}

      {pending.length > 0 && <Text style={styles.sectionTitle}>Pending review</Text>}
      {pending.map((e) => (
        <VerificationCard
          key={e.details.user_id}
          entry={e}
          onApprove={() => setStatus.mutate({ userId: e.details.user_id, status: 'verified' })}
          onReject={() => setStatus.mutate({ userId: e.details.user_id, status: 'rejected' })}
        />
      ))}

      {others.length > 0 && <Text style={styles.sectionTitle}>Other</Text>}
      {others.map((e) => (
        <VerificationCard key={e.details.user_id} entry={e} />
      ))}
    </Screen>
  );
}

function VerificationCard({
  entry,
  onApprove,
  onReject,
}: {
  entry: Awaited<ReturnType<typeof adminListVerifications>>[number];
  onApprove?: () => void;
  onReject?: () => void;
}) {
  const d = entry.details;
  return (
    <Card>
      <View style={styles.headRow}>
        <Text style={styles.name}>{entry.display_name}</Text>
        <Text style={styles.status}>{d.verification_status}</Text>
      </View>

      <Text style={styles.label}>Bio-code to check on profile:</Text>
      <Text style={styles.code}>{d.verification_code}</Text>

      {d.platforms.length > 0 ? (
        d.platforms.map((p) => (
          <View key={p.platform} style={styles.platformRow}>
            <Ionicons
              name={
                (p.platform === 'tiktok'
                  ? 'logo-tiktok'
                  : p.platform === 'instagram'
                    ? 'logo-instagram'
                    : 'logo-youtube') as never
              }
              size={16}
              color={colors.primary}
            />
            <Text style={styles.platformText}>
              {p.handle || '(no handle)'} · {formatFollowers(p.followers)} followers
            </Text>
          </View>
        ))
      ) : (
        <Subtitle>No platforms added.</Subtitle>
      )}

      <Text style={styles.label}>CNIC documents:</Text>
      <View style={styles.cnicRow}>
        {d.cnic_front_url ? (
          <Image source={{ uri: d.cnic_front_url }} style={styles.cnicImage} />
        ) : (
          <View style={styles.cnicMissing}>
            <Text style={styles.cnicMissingText}>front missing</Text>
          </View>
        )}
        {d.cnic_back_url ? (
          <Image source={{ uri: d.cnic_back_url }} style={styles.cnicImage} />
        ) : (
          <View style={styles.cnicMissing}>
            <Text style={styles.cnicMissingText}>back missing</Text>
          </View>
        )}
      </View>

      {onApprove && (
        <View style={styles.actionsRow}>
          <Button title="Approve ✓" onPress={onApprove} style={{ flex: 1 }} />
          <Button title="Reject" variant="outline" onPress={onReject!} style={{ flex: 1 }} />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  status: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'capitalize',
  },
  label: {
    fontSize: font.small,
    color: colors.textMuted,
    fontWeight: '600',
  },
  code: {
    fontSize: font.h2,
    fontWeight: '900',
    letterSpacing: 2,
    color: colors.primaryDark,
  },
  platformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  platformText: {
    fontSize: font.small,
    color: colors.text,
    fontWeight: '600',
  },
  cnicRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cnicImage: {
    flex: 1,
    height: 90,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  cnicMissing: {
    flex: 1,
    height: 90,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cnicMissingText: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
