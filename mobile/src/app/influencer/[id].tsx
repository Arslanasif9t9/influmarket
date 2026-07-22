import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/influencer-card';
import { Button, Card, PageHeader, Screen, Subtitle } from '@/components/ui';
import { Stars } from '@/app/order/[id]';
import {
  getInfluencerListing,
  getOrCreateConversation,
  listReviewsFor,
  reviewsSummary,
} from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import {
  CLIENT_FEE,
  SERVICE_TYPE_LABELS,
  formatFollowers,
  type Platform,
  type Service,
} from '@/types';

const PLATFORM_ICONS: Record<Platform, string> = {
  tiktok: 'logo-tiktok',
  instagram: 'logo-instagram',
  youtube: 'logo-youtube',
};

const PLATFORM_LABELS: Record<Platform, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube',
};

export default function InfluencerDetail() {
  const router = useRouter();
  const { profile } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: listing, isLoading } = useQuery({
    queryKey: ['influencer', id],
    queryFn: () => getInfluencerListing(id!),
    enabled: !!id,
  });
  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', id],
    queryFn: () => listReviewsFor(id!),
    enabled: !!id,
  });

  const openChat = async () => {
    if (!profile || !listing) return;
    const convId = await getOrCreateConversation({
      clientId: profile.id,
      clientName: profile.full_name,
      influencerId: listing.id,
      influencerName: listing.full_name,
    });
    router.push({ pathname: '/chat/[id]', params: { id: convId } });
  };

  if (isLoading || !listing) {
    return (
      <Screen>
        <PageHeader title="Influencer" />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <PageHeader title="" />

      {/* Header */}
      <View style={styles.header}>
        <Avatar name={listing.full_name} size={84} />
        <View style={styles.nameRow}>
          <Text style={styles.name}>{listing.full_name}</Text>
          {listing.verified && (
            <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
          )}
        </View>
        {(() => {
          const real = reviewsSummary(reviews);
          const rating = real.avg ?? listing.rating;
          const count = real.count > 0 ? real.count : listing.reviews_count;
          return rating != null ? (
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={15} color="#F59E0B" />
              <Text style={styles.rating}>{rating.toFixed(1)}</Text>
              <Text style={styles.reviews}>({count} reviews)</Text>
            </View>
          ) : (
            <Text style={styles.reviews}>New on InfluMarket</Text>
          );
        })()}
        <View style={styles.niches}>
          {listing.niches.map((n) => (
            <View key={n} style={styles.nicheChip}>
              <Text style={styles.nicheText}>{n}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Platform stats */}
      <View style={styles.platformsRow}>
        {listing.platforms.map((p) => (
          <View key={p.platform} style={styles.platformCard}>
            <Ionicons name={PLATFORM_ICONS[p.platform] as never} size={22} color={colors.primary} />
            <Text style={styles.platformFollowers}>{formatFollowers(p.followers)}</Text>
            <Text style={styles.platformHandle} numberOfLines={1}>
              {p.handle || PLATFORM_LABELS[p.platform]}
            </Text>
          </View>
        ))}
      </View>

      {/* Message button (clients only) */}
      {profile?.role === 'client' && (
        <Button title="Message" variant="outline" onPress={openChat} />
      )}

      {/* Verified trust strip */}
      {listing.verified && (
        <Card style={styles.trustCard}>
          <Ionicons name="shield-checkmark" size={18} color={colors.success} />
          <Text style={styles.trustText}>
            Identity & account verified · Escrow-protected payments · Refund if not delivered
          </Text>
        </Card>
      )}

      {/* Bio */}
      {listing.bio ? (
        <>
          <Text style={styles.sectionTitle}>About</Text>
          <Subtitle>{listing.bio}</Subtitle>
        </>
      ) : null}

      {/* Services */}
      <Text style={styles.sectionTitle}>Services</Text>
      {listing.services.length === 0 ? (
        <Subtitle>No services listed yet.</Subtitle>
      ) : (
        listing.services
          .filter((s) => s.active)
          .map((s) => <ServiceRow key={s.id} service={s} influencerId={listing.id} />)
      )}

      {/* Reviews */}
      <Text style={styles.sectionTitle}>
        Reviews{reviews.length > 0 ? ` (${reviews.length})` : ''}
      </Text>
      {reviews.length === 0 ? (
        <Card>
          <Subtitle>
            {listing.reviews_count > 0
              ? `${listing.reviews_count} completed orders on the platform.`
              : 'No reviews yet — be the first to work with this creator.'}
          </Subtitle>
        </Card>
      ) : (
        reviews.map((r) => (
          <Card key={r.id}>
            <View style={styles.reviewHead}>
              <Text style={styles.reviewName}>{r.from_name}</Text>
              <Text style={styles.reviewDate}>
                {new Date(r.created_at).toLocaleDateString()}
              </Text>
            </View>
            <Stars value={r.stars} />
            {r.text ? <Subtitle>{r.text}</Subtitle> : null}
          </Card>
        ))
      )}
    </Screen>
  );
}

function ServiceRow({ service, influencerId }: { service: Service; influencerId: string }) {
  const router = useRouter();
  const { profile } = useAuth();
  const clientTotal = Math.round(service.price * (1 + CLIENT_FEE));

  const order = () =>
    router.push({
      pathname: '/order/new',
      params: { influencerId, serviceId: service.id },
    });

  return (
    <Card>
      <View style={styles.serviceTop}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.serviceTitle}>{service.title}</Text>
          <Text style={styles.serviceType}>{SERVICE_TYPE_LABELS[service.type]}</Text>
        </View>
        <Text style={styles.servicePrice}>Rs {service.price.toLocaleString()}</Text>
      </View>
      {service.description ? (
        <Text style={styles.serviceDesc} numberOfLines={3}>
          {service.description}
        </Text>
      ) : null}
      <View style={styles.serviceBottom}>
        <View style={styles.deliveryRow}>
          <Ionicons name="time-outline" size={14} color={colors.textMuted} />
          <Text style={styles.deliveryText}>{service.delivery_days} day delivery</Text>
        </View>
        <Text style={styles.totalHint}>
          Total with protection fee: Rs {clientTotal.toLocaleString()}
        </Text>
      </View>
      {profile?.role === 'client' && <Button title="Order now" onPress={order} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  name: {
    fontSize: font.h1,
    fontWeight: '800',
    color: colors.text,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rating: {
    fontSize: font.body,
    fontWeight: '800',
    color: colors.text,
  },
  reviews: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  niches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    justifyContent: 'center',
  },
  nicheChip: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  nicheText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  platformsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  platformCard: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  platformFollowers: {
    fontSize: font.h2,
    fontWeight: '800',
    color: colors.text,
  },
  platformHandle: {
    fontSize: 11,
    color: colors.textMuted,
  },
  trustCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
  },
  trustText: {
    flex: 1,
    fontSize: font.small,
    color: '#166534',
    fontWeight: '600',
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  serviceTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  serviceTitle: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  serviceType: {
    fontSize: font.small,
    color: colors.primary,
    fontWeight: '600',
  },
  servicePrice: {
    fontSize: font.h2,
    fontWeight: '800',
    color: colors.text,
  },
  serviceDesc: {
    fontSize: font.small,
    color: colors.textMuted,
    lineHeight: 19,
  },
  serviceBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  deliveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deliveryText: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  totalHint: {
    fontSize: 11,
    color: colors.textMuted,
  },
  reviewHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewName: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  reviewDate: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
