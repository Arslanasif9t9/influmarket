import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, PageHeader, Screen, Subtitle, TextField } from '@/components/ui';
import {
  getClientDetails,
  getInfluencerDetails,
  saveClientDetails,
  saveInfluencerDetails,
} from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import { NICHES, type InfluencerDetails, type Platform, type PlatformStat } from '@/types';

export default function EditProfile() {
  const { profile } = useAuth();
  if (!profile) return <Redirect href="/(auth)/welcome" />;
  return profile.role === 'influencer' ? (
    <InfluencerForm userId={profile.id} />
  ) : (
    <ClientForm userId={profile.id} />
  );
}

// ================= Influencer =================

const PLATFORMS: { id: Platform; label: string; icon: string }[] = [
  { id: 'tiktok', label: 'TikTok', icon: 'logo-tiktok' },
  { id: 'instagram', label: 'Instagram', icon: 'logo-instagram' },
  { id: 'youtube', label: 'YouTube', icon: 'logo-youtube' },
];

function InfluencerForm({ userId }: { userId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['inf-details', userId],
    queryFn: () => getInfluencerDetails(userId),
  });

  const [bio, setBio] = useState('');
  const [niches, setNiches] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<PlatformStat[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (data && !loaded) {
      setBio(data.bio);
      setNiches(data.niches);
      setPlatforms(data.platforms);
      setLoaded(true);
    }
  }, [data, loaded]);

  const save = useMutation({
    mutationFn: async () => {
      const next: InfluencerDetails = { ...(data as InfluencerDetails), bio, niches, platforms };
      await saveInfluencerDetails(next);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inf-details', userId] });
      router.back();
    },
  });

  const toggleNiche = (n: string) =>
    setNiches((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]));

  const togglePlatform = (p: Platform) =>
    setPlatforms((prev) =>
      prev.some((x) => x.platform === p)
        ? prev.filter((x) => x.platform !== p)
        : [...prev, { platform: p, handle: '', followers: 0 }],
    );

  const updatePlatform = (p: Platform, patch: Partial<PlatformStat>) =>
    setPlatforms((prev) => prev.map((x) => (x.platform === p ? { ...x, ...patch } : x)));

  return (
    <Screen scroll>
      <PageHeader title="Edit profile" />

      <TextField
        label="Bio"
        placeholder="Tell brands who you are and what you create..."
        value={bio}
        onChangeText={setBio}
        multiline
        numberOfLines={4}
        style={styles.multiline}
      />

      <Text style={styles.sectionTitle}>Niches</Text>
      <View style={styles.chips}>
        {NICHES.map((n) => {
          const on = niches.includes(n);
          return (
            <Pressable
              key={n}
              onPress={() => toggleNiche(n)}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{n}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Platforms</Text>
      <Subtitle>Select your platforms and add your handle + follower count.</Subtitle>
      {PLATFORMS.map(({ id, label, icon }) => {
        const stat = platforms.find((x) => x.platform === id);
        return (
          <Card key={id}>
            <Pressable onPress={() => togglePlatform(id)} style={styles.platformRow}>
              <Ionicons name={icon as never} size={22} color={colors.primary} />
              <Text style={styles.platformLabel}>{label}</Text>
              <Ionicons
                name={stat ? 'checkbox' : 'square-outline'}
                size={22}
                color={stat ? colors.primary : colors.textMuted}
              />
            </Pressable>
            {stat && (
              <View style={{ gap: spacing.sm }}>
                <TextField
                  label="Handle"
                  placeholder="@username"
                  value={stat.handle}
                  onChangeText={(t) => updatePlatform(id, { handle: t })}
                  autoCapitalize="none"
                />
                <TextField
                  label="Followers"
                  placeholder="e.g. 50000"
                  value={stat.followers ? String(stat.followers) : ''}
                  onChangeText={(t) => updatePlatform(id, { followers: Number(t.replace(/\D/g, '')) || 0 })}
                  keyboardType="number-pad"
                />
              </View>
            )}
          </Card>
        );
      })}

      <Button title="Save profile" onPress={() => save.mutate()} loading={save.isPending} />
    </Screen>
  );
}

// ================= Client =================

function ClientForm({ userId }: { userId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['client-details', userId],
    queryFn: () => getClientDetails(userId),
  });

  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (data && !loaded) {
      setBusinessName(data.business_name);
      setDescription(data.description);
      setWebsite(data.website);
      setLoaded(true);
    }
  }, [data, loaded]);

  const save = useMutation({
    mutationFn: () =>
      saveClientDetails({
        user_id: userId,
        business_name: businessName.trim(),
        description: description.trim(),
        website: website.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-details', userId] });
      router.back();
    },
  });

  return (
    <Screen scroll>
      <PageHeader title="Business profile" />
      <TextField
        label="Business name"
        placeholder="e.g. Khan Foods"
        value={businessName}
        onChangeText={setBusinessName}
      />
      <TextField
        label="About your business"
        placeholder="What do you sell? Who are your customers?"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        style={styles.multiline}
      />
      <TextField
        label="Website / social link (optional)"
        placeholder="https://..."
        value={website}
        onChangeText={setWebsite}
        autoCapitalize="none"
      />
      <Button title="Save profile" onPress={() => save.mutate()} loading={save.isPending} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  multiline: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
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
  platformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  platformLabel: {
    flex: 1,
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
});
