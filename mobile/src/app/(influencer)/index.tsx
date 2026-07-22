import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Screen, Subtitle, Title } from '@/components/ui';
import { getInfluencerDetails, getWallet, listOrders, listServices } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';

export default function InfluencerDashboard() {
  const router = useRouter();
  const profile = useAuth((s) => s.profile);

  const { data: details } = useQuery({
    queryKey: ['inf-details', profile?.id],
    queryFn: () => getInfluencerDetails(profile!.id),
    enabled: !!profile,
  });
  const { data: services = [] } = useQuery({
    queryKey: ['services', profile?.id],
    queryFn: () => listServices(profile!.id),
    enabled: !!profile,
  });
  const { data: wallet } = useQuery({
    queryKey: ['wallet', profile?.id],
    queryFn: () => getWallet(profile!.id),
    enabled: !!profile,
  });
  const { data: orders = [] } = useQuery({
    queryKey: ['orders', profile?.id],
    queryFn: () => listOrders(profile!.id),
    enabled: !!profile,
  });

  const verified = details?.verification_status === 'verified';
  const activeCount = orders.filter((o) =>
    ['awaiting_acceptance', 'active', 'delivered', 'revision'].includes(o.status),
  ).length;

  return (
    <Screen scroll>
      <Subtitle>Welcome back 👋</Subtitle>
      <Title>{profile?.full_name}</Title>

      <View style={styles.statsRow}>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/wallet')}>
          <StatCard
            icon="wallet"
            label="Balance"
            value={`Rs ${(wallet?.available ?? 0).toLocaleString()}`}
          />
        </Pressable>
        <StatCard icon="receipt" label="Active orders" value={String(activeCount)} />
        <StatCard icon="star" label="Rating" value="—" />
      </View>

      {!verified && (
        <Pressable onPress={() => router.push('/verification')}>
          <Card style={styles.verifyCard}>
            <View style={styles.verifyHeader}>
              <Ionicons name="shield-checkmark" size={22} color={colors.warning} />
              <Text style={styles.verifyTitle}>
                {details?.verification_status === 'pending'
                  ? 'Verification under review'
                  : 'Get verified to receive orders'}
              </Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </View>
            <Subtitle>
              {details?.verification_status === 'pending'
                ? 'Our team is reviewing your submission (1–2 days).'
                : 'Verify your TikTok/Instagram account and identity to appear in search and start earning.'}
            </Subtitle>
          </Card>
        </Pressable>
      )}

      <Pressable onPress={() => router.push('/services')}>
        <Card>
          <View style={styles.verifyHeader}>
            <Ionicons name="pricetags" size={20} color={colors.primary} />
            <Text style={styles.verifyTitle}>
              Your services {services.length > 0 ? `(${services.length})` : ''}
            </Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
          <Subtitle>
            {services.length > 0
              ? 'Manage your service packages and prices.'
              : 'Create service packages — e.g. "1 TikTok video — Rs 15,000" — with your own prices.'}
          </Subtitle>
        </Card>
      </Pressable>

      <Pressable onPress={() => router.push('/edit-profile')}>
        <Card>
          <View style={styles.verifyHeader}>
            <Ionicons name="person-circle" size={20} color={colors.primary} />
            <Text style={styles.verifyTitle}>
              {details?.bio ? 'Edit your profile' : 'Complete your profile'}
            </Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
          <Subtitle>
            {details?.bio
              ? 'Bio, niches and platform stats.'
              : 'Add your bio, niches and follower stats so brands can find you.'}
          </Subtitle>
        </Card>
      </Pressable>

      <Card style={styles.tipCard}>
        <Ionicons name="lock-closed" size={18} color={colors.success} />
        <Text style={styles.tipText}>
          Payments are escrow-secured: the client pays BEFORE you start working, so your
          earnings are always guaranteed.
        </Text>
      </Card>
    </Screen>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: font.h2,
    fontWeight: '800',
    color: colors.text,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  verifyCard: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
  },
  verifyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  verifyTitle: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
  },
  tipText: {
    flex: 1,
    fontSize: font.small,
    color: '#166534',
    lineHeight: 18,
    fontWeight: '600',
  },
});
