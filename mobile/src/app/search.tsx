import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { InfluencerCard } from '@/components/influencer-card';
import { EmptyState } from '@/components/screens';
import { PageHeader, Screen } from '@/components/ui';
import { listInfluencers } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { NICHES, type MarketSort, type Platform } from '@/types';

const PLATFORM_OPTIONS: { id: Platform; label: string }[] = [
  { id: 'tiktok', label: 'TikTok' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'youtube', label: 'YouTube' },
];

const FOLLOWER_OPTIONS = [
  { label: '10K+', value: 10_000 },
  { label: '50K+', value: 50_000 },
  { label: '100K+', value: 100_000 },
  { label: '500K+', value: 500_000 },
];

const SORT_OPTIONS: { id: MarketSort; label: string }[] = [
  { id: 'rating', label: 'Top rated' },
  { id: 'followers', label: 'Most followers' },
  { id: 'price_asc', label: 'Lowest price' },
  { id: 'price_desc', label: 'Highest price' },
];

export default function Search() {
  const params = useLocalSearchParams<{ platform?: string; niche?: string }>();

  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState<Platform | undefined>(
    (params.platform as Platform) || undefined,
  );
  const [niche, setNiche] = useState<string | undefined>(params.niche || undefined);
  const [minFollowers, setMinFollowers] = useState<number | undefined>(undefined);
  const [sort, setSort] = useState<MarketSort>('rating');

  const { data: results = [], isLoading } = useQuery({
    queryKey: ['market', { search, platform, niche, minFollowers, sort }],
    queryFn: () => listInfluencers({ search, platform, niche, minFollowers, sort }),
  });

  return (
    <Screen style={{ paddingBottom: 0 }}>
      <PageHeader title="Find influencers" />

      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          placeholder="Search by name, handle or keyword..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
          autoCapitalize="none"
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.filtersRow}
      >
        {PLATFORM_OPTIONS.map((p) => (
          <FilterChip
            key={p.id}
            label={p.label}
            on={platform === p.id}
            onPress={() => setPlatform(platform === p.id ? undefined : p.id)}
          />
        ))}
        <View style={styles.divider} />
        {FOLLOWER_OPTIONS.map((f) => (
          <FilterChip
            key={f.value}
            label={f.label}
            on={minFollowers === f.value}
            onPress={() => setMinFollowers(minFollowers === f.value ? undefined : f.value)}
          />
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.filtersRow}
      >
        {NICHES.map((n) => (
          <FilterChip
            key={n}
            label={n}
            on={niche === n}
            onPress={() => setNiche(niche === n ? undefined : n)}
          />
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.filtersRow}
      >
        {SORT_OPTIONS.map((s) => (
          <FilterChip
            key={s.id}
            label={s.label}
            on={sort === s.id}
            onPress={() => setSort(s.id)}
            subtle
          />
        ))}
      </ScrollView>

      <FlatList
        data={results}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <InfluencerCard listing={item} />}
        ListEmptyComponent={
          isLoading ? null : (
            <EmptyState
              icon="search-outline"
              title="No influencers found"
              message="Try removing some filters or searching a different keyword."
            />
          )
        }
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

function FilterChip({
  label,
  on,
  onPress,
  subtle = false,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  subtle?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, subtle && styles.chipSubtle, on && styles.chipOn]}
    >
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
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
  searchInput: {
    flex: 1,
    fontSize: font.body,
    color: colors.text,
  },
  filtersRow: {
    gap: spacing.xs,
    alignItems: 'center',
    paddingVertical: 2,
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: colors.border,
    marginHorizontal: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSubtle: {
    borderStyle: 'dashed',
  },
  chipOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  chipText: {
    fontSize: font.small,
    fontWeight: '600',
    color: colors.textMuted,
  },
  chipTextOn: {
    color: colors.primaryDark,
  },
  list: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
    paddingTop: spacing.xs,
  },
});
