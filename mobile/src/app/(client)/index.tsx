import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FeaturedCard, InfluencerCard } from '@/components/influencer-card';
import { Card, Screen, Subtitle, Title } from '@/components/ui';
import { listInfluencers } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import type { Platform } from '@/types';

export default function ClientHome() {
  const router = useRouter();
  const profile = useAuth((s) => s.profile);

  const { data: featured = [] } = useQuery({
    queryKey: ['market', 'featured'],
    queryFn: () => listInfluencers({ sort: 'rating' }),
  });

  return (
    <Screen scroll>
      <Subtitle>Welcome back 👋</Subtitle>
      <Title>{profile?.full_name}</Title>

      {/* Search bar → search screen */}
      <Pressable onPress={() => router.push('/search')} style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <Text style={styles.searchPlaceholder}>Search influencers...</Text>
      </Pressable>

      <Card style={styles.banner}>
        <Ionicons name="shield-checkmark" size={22} color={colors.primary} />
        <Text style={styles.bannerText}>
          Every order is escrow-protected: influencer only gets paid after you approve the
          delivered promotion.
        </Text>
      </Card>

      {/* Featured creators */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Featured creators</Text>
        <Pressable onPress={() => router.push('/search')}>
          <Text style={styles.seeAll}>See all →</Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.featuredRow}
        style={{ flexGrow: 0 }}
      >
        {featured.slice(0, 6).map((l) => (
          <FeaturedCard key={l.id} listing={l} />
        ))}
      </ScrollView>

      {/* Browse by platform */}
      <Text style={styles.sectionTitle}>Browse by platform</Text>
      <View style={styles.grid}>
        <CategoryTile icon="logo-tiktok" label="TikTok" onPress={() => goPlatform(router, 'tiktok')} />
        <CategoryTile icon="logo-instagram" label="Instagram" onPress={() => goPlatform(router, 'instagram')} />
        <CategoryTile icon="logo-youtube" label="YouTube" onPress={() => goPlatform(router, 'youtube')} />
        <CategoryTile icon="grid" label="All niches" onPress={() => router.push('/search')} />
      </View>

      {/* Top rated list */}
      <Text style={styles.sectionTitle}>Top rated</Text>
      <View style={{ gap: spacing.sm }}>
        {featured.slice(0, 3).map((l) => (
          <InfluencerCard key={l.id} listing={l} />
        ))}
      </View>
    </Screen>
  );
}

function goPlatform(router: ReturnType<typeof useRouter>, platform: Platform) {
  router.push({ pathname: '/search', params: { platform } });
}

function CategoryTile({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}>
      <Ionicons name={icon} size={26} color={colors.primary} />
      <Text style={styles.tileLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 46,
  },
  searchPlaceholder: {
    fontSize: font.body,
    color: colors.textMuted,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  bannerText: {
    flex: 1,
    fontSize: font.small,
    color: colors.primaryDark,
    lineHeight: 18,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  seeAll: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.primary,
  },
  featuredRow: {
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    width: '48%',
    flexGrow: 1,
    aspectRatio: 2.2,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  tilePressed: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  tileLabel: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.text,
  },
});
