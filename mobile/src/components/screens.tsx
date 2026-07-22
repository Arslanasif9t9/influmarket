// Shared screens used by both the client and influencer tab areas.
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Screen, Subtitle, Title } from '@/components/ui';
import { listConversations, listOrders } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import { ORDER_STATUS_META } from '@/types';

export function EmptyState({
  icon,
  title,
  message,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={34} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
    </View>
  );
}

export function OrdersScreen() {
  const router = useRouter();
  const { profile } = useAuth();

  const { data: orders = [] } = useQuery({
    queryKey: ['orders', profile?.id],
    queryFn: () => listOrders(profile!.id),
    enabled: !!profile,
  });

  return (
    <Screen scroll style={{ flexGrow: 1 }}>
      <Title>Orders</Title>
      {orders.length === 0 ? (
        <View style={{ flex: 1, minHeight: 400 }}>
          <EmptyState
            icon="receipt-outline"
            title="No orders yet"
            message={
              profile?.role === 'client'
                ? 'Find an influencer in the marketplace and place your first escrow-protected order.'
                : 'Orders from clients will appear here. Get verified and add services so brands can find you.'
            }
          />
        </View>
      ) : (
        orders.map((o) => {
          const meta = ORDER_STATUS_META[o.status];
          const other = profile?.id === o.client_id ? o.influencer_name : o.client_name;
          return (
            <Pressable
              key={o.id}
              onPress={() => router.push({ pathname: '/order/[id]', params: { id: o.id } })}
            >
              <Card>
                <View style={styles.orderTop}>
                  <Text style={styles.orderTitle} numberOfLines={1}>
                    {o.service_title}
                  </Text>
                  <View style={[styles.orderStatus, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.orderStatusText, { color: meta.color }]}>
                      {meta.label}
                    </Text>
                  </View>
                </View>
                <View style={styles.orderBottom}>
                  <Text style={styles.orderMeta}>
                    {profile?.id === o.client_id ? 'with' : 'from'} {other}
                  </Text>
                  <Text style={styles.orderPrice}>Rs {o.price.toLocaleString()}</Text>
                </View>
              </Card>
            </Pressable>
          );
        })
      )}
    </Screen>
  );
}

export function ChatScreen() {
  const router = useRouter();
  const { profile } = useAuth();

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations', profile?.id],
    queryFn: () => listConversations(profile!.id),
    enabled: !!profile,
    refetchInterval: 5_000,
  });

  return (
    <Screen scroll style={{ flexGrow: 1 }}>
      <Title>Messages</Title>
      {conversations.length === 0 ? (
        <View style={{ flex: 1, minHeight: 400 }}>
          <EmptyState
            icon="chatbubbles-outline"
            title="No messages yet"
            message={
              profile?.role === 'client'
                ? 'Open an influencer profile and tap "Message" to start a conversation.'
                : 'Client inquiries will appear here.'
            }
          />
        </View>
      ) : (
        conversations.map((c) => {
          const otherName = profile?.id === c.client_id ? c.influencer_name : c.client_name;
          return (
            <Pressable
              key={c.id}
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })}
            >
              <Card>
                <View style={styles.convRow}>
                  <View style={styles.convAvatar}>
                    <Text style={styles.convAvatarText}>
                      {otherName.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.convName}>{otherName}</Text>
                    <Text style={styles.convPreview} numberOfLines={1}>
                      {c.last_message || 'Start the conversation...'}
                    </Text>
                  </View>
                  <Text style={styles.convTime}>
                    {new Date(c.last_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </Card>
            </Pressable>
          );
        })
      )}
    </Screen>
  );
}

export function ProfileScreen() {
  const router = useRouter();
  const { profile, isDemo, signOut } = useAuth();

  return (
    <Screen scroll>
      <Title>Profile</Title>

      <Card style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(profile?.full_name ?? '?').slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{profile?.full_name}</Text>
          <View style={styles.roleRow}>
            <Ionicons
              name={profile?.role === 'client' ? 'briefcase' : 'star'}
              size={13}
              color={colors.primary}
            />
            <Text style={styles.roleText}>
              {profile?.role === 'client' ? 'Client' : 'Influencer'}
              {isDemo ? ' · demo' : ''}
            </Text>
          </View>
        </View>
      </Card>

      <MenuRow
        icon="person-circle-outline"
        label={profile?.role === 'client' ? 'Business profile' : 'Edit profile'}
        onPress={() => router.push('/edit-profile')}
      />
      {profile?.role === 'influencer' && (
        <>
          <MenuRow
            icon="pricetags-outline"
            label="My services"
            onPress={() => router.push('/services')}
          />
          <MenuRow
            icon="shield-checkmark-outline"
            label="Verification"
            onPress={() => router.push('/verification')}
          />
        </>
      )}

      <Button
        title="Sign out"
        variant="outline"
        onPress={async () => {
          await signOut();
          router.replace('/(auth)/welcome');
        }}
      />
    </Screen>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={styles.menuRow}>
          <Ionicons name={icon} size={22} color={colors.primary} />
          <Text style={styles.menuLabel}>{label}</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
  },
  emptyMessage: {
    fontSize: font.body,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 21,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: font.h1,
    fontWeight: '800',
  },
  name: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  roleText: {
    fontSize: font.small,
    color: colors.textMuted,
    fontWeight: '600',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  menuLabel: {
    flex: 1,
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  orderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  orderTitle: {
    flex: 1,
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  orderStatus: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  orderStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  orderBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderMeta: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  orderPrice: {
    fontSize: font.body,
    fontWeight: '800',
    color: colors.text,
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  convAvatar: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  convAvatarText: {
    color: colors.white,
    fontSize: font.h2,
    fontWeight: '800',
  },
  convName: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  convPreview: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  convTime: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
