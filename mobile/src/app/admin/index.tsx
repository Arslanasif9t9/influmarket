import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, PageHeader, Screen, Subtitle } from '@/components/ui';
import {
  adminListDisputes,
  adminListFlaggedMessages,
  adminListPendingPayments,
  adminListVerifications,
  adminListWithdrawals,
} from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAdmin } from '@/stores/admin';

export default function AdminDashboard() {
  const router = useRouter();
  const lock = useAdmin((s) => s.lock);

  const { data: verifications = [] } = useQuery({
    queryKey: ['admin-verifications'],
    queryFn: adminListVerifications,
  });
  const { data: withdrawals = [] } = useQuery({
    queryKey: ['admin-withdrawals'],
    queryFn: adminListWithdrawals,
  });
  const { data: disputes = [] } = useQuery({
    queryKey: ['admin-disputes'],
    queryFn: adminListDisputes,
  });
  const { data: flagged = [] } = useQuery({
    queryKey: ['admin-flagged'],
    queryFn: adminListFlaggedMessages,
  });
  const { data: pendingPayments = [] } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: adminListPendingPayments,
  });

  const pendingVerifications = verifications.filter(
    (v) => v.details.verification_status === 'pending',
  ).length;
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending').length;

  return (
    <Screen scroll>
      <PageHeader title="Admin panel" />
      <Subtitle>Operations dashboard — verification, payouts, disputes, moderation.</Subtitle>

      <QueueCard
        icon="shield-checkmark"
        title="Verifications"
        badge={pendingVerifications}
        description="Review code-in-bio + CNIC submissions"
        onPress={() => router.push('/admin/verifications')}
      />
      <QueueCard
        icon="card"
        title="Payments"
        badge={pendingPayments.length}
        description="Confirm client transfers to fund escrow"
        onPress={() => router.push('/admin/payments')}
      />
      <QueueCard
        icon="cash"
        title="Withdrawals"
        badge={pendingWithdrawals}
        description="Process influencer payout requests"
        onPress={() => router.push('/admin/withdrawals')}
      />
      <QueueCard
        icon="alert-circle"
        title="Disputes"
        badge={disputes.length}
        description="Resolve order disputes — release or refund escrow"
        onPress={() => router.push('/admin/disputes')}
      />
      <QueueCard
        icon="eye-off"
        title="Flagged messages"
        badge={flagged.length}
        description="Users who tried to share contact info"
        onPress={() => router.push('/admin/flagged')}
      />
      <QueueCard
        icon="wallet"
        title="Payment methods"
        badge={0}
        description="Manage the accounts clients pay into"
        onPress={() => router.push('/admin/payment-methods')}
      />

      <Button title="Lock admin panel" variant="outline" onPress={lock} />
    </Screen>
  );
}

function QueueCard({
  icon,
  title,
  badge,
  description,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  badge: number;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={styles.row}>
          <View style={styles.iconBox}>
            <Ionicons name={icon} size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.desc}>{description}</Text>
          </View>
          {badge > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  desc: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  badge: {
    minWidth: 26,
    height: 26,
    borderRadius: radius.full,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: colors.white,
    fontSize: font.small,
    fontWeight: '800',
  },
});
