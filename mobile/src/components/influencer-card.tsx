import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, spacing } from '@/lib/theme';
import {
  formatFollowers,
  minPrice,
  totalFollowers,
  type InfluencerListing,
  type Platform,
} from '@/types';

const PLATFORM_ICONS: Record<Platform, string> = {
  tiktok: 'logo-tiktok',
  instagram: 'logo-instagram',
  youtube: 'logo-youtube',
};

export function Avatar({ name, size = 52 }: { name: string; size?: number }) {
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>
        {name.slice(0, 1).toUpperCase()}
      </Text>
    </View>
  );
}

export function InfluencerCard({ listing }: { listing: InfluencerListing }) {
  const router = useRouter();
  const price = minPrice(listing);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/influencer/[id]', params: { id: listing.id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
    >
      <View style={styles.topRow}>
        <Avatar name={listing.full_name} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {listing.full_name}
            </Text>
            {listing.verified && (
              <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
            )}
          </View>
          <View style={styles.platformsRow}>
            {listing.platforms.map((p) => (
              <View key={p.platform} style={styles.platformChip}>
                <Ionicons name={PLATFORM_ICONS[p.platform] as never} size={12} color={colors.textMuted} />
                <Text style={styles.platformText}>{formatFollowers(p.followers)}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={styles.ratingCol}>
          {listing.rating != null ? (
            <>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text style={styles.rating}>{listing.rating.toFixed(1)}</Text>
              </View>
              <Text style={styles.reviews}>({listing.reviews_count})</Text>
            </>
          ) : (
            <Text style={styles.reviews}>New</Text>
          )}
        </View>
      </View>

      <Text style={styles.bio} numberOfLines={2}>
        {listing.bio}
      </Text>

      <View style={styles.bottomRow}>
        <View style={styles.niches}>
          {listing.niches.slice(0, 3).map((n) => (
            <View key={n} style={styles.nicheChip}>
              <Text style={styles.nicheText}>{n}</Text>
            </View>
          ))}
        </View>
        {price != null && (
          <Text style={styles.price}>
            from <Text style={styles.priceAmount}>Rs {price.toLocaleString()}</Text>
          </Text>
        )}
      </View>
    </Pressable>
  );
}

/** Compact vertical card for horizontal "featured" carousels. */
export function FeaturedCard({ listing }: { listing: InfluencerListing }) {
  const router = useRouter();
  const price = minPrice(listing);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/influencer/[id]', params: { id: listing.id } })}
      style={({ pressed }) => [styles.featured, pressed && { opacity: 0.9 }]}
    >
      <Avatar name={listing.full_name} size={56} />
      <View style={styles.nameRow}>
        <Text style={styles.featuredName} numberOfLines={1}>
          {listing.full_name}
        </Text>
        {listing.verified && <Ionicons name="checkmark-circle" size={14} color={colors.primary} />}
      </View>
      <Text style={styles.featuredMeta}>
        {formatFollowers(totalFollowers(listing))} followers
      </Text>
      {listing.rating != null && (
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={12} color="#F59E0B" />
          <Text style={styles.featuredRating}>{listing.rating.toFixed(1)}</Text>
        </View>
      )}
      {price != null && (
        <Text style={styles.featuredPrice}>Rs {price.toLocaleString()}+</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontWeight: '800',
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  name: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
    flexShrink: 1,
  },
  platformsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  platformChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  platformText: {
    fontSize: font.small,
    color: colors.textMuted,
    fontWeight: '600',
  },
  ratingCol: {
    alignItems: 'flex-end',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rating: {
    fontSize: font.small,
    fontWeight: '800',
    color: colors.text,
  },
  reviews: {
    fontSize: 11,
    color: colors.textMuted,
  },
  bio: {
    fontSize: font.small,
    color: colors.textMuted,
    lineHeight: 19,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  niches: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexShrink: 1,
    flexWrap: 'wrap',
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
  price: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  priceAmount: {
    fontWeight: '800',
    color: colors.text,
  },
  featured: {
    width: 140,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  featuredName: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.text,
    flexShrink: 1,
  },
  featuredMeta: {
    fontSize: 11,
    color: colors.textMuted,
  },
  featuredRating: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  featuredPrice: {
    fontSize: font.small,
    fontWeight: '800',
    color: colors.primary,
  },
});
