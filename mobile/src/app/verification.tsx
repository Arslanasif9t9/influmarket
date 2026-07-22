import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, PageHeader, Screen, Subtitle } from '@/components/ui';
import { getInfluencerDetails, saveInfluencerDetails } from '@/lib/repo';
import { uploadImage } from '@/lib/upload';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import type { InfluencerDetails, VerificationStatus } from '@/types';

const STATUS_META: Record<
  VerificationStatus,
  { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  unverified: { label: 'Not verified', color: '#92400E', bg: '#FEF3C7', icon: 'alert-circle' },
  pending: { label: 'Under review', color: '#1E40AF', bg: '#DBEAFE', icon: 'time' },
  verified: { label: 'Verified', color: '#166534', bg: '#DCFCE7', icon: 'shield-checkmark' },
  rejected: { label: 'Rejected — try again', color: '#991B1B', bg: '#FEE2E2', icon: 'close-circle' },
};

export default function Verification() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile, isDemo } = useAuth();
  const [copied, setCopied] = useState(false);
  const [uploading, setUploading] = useState<'front' | 'back' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ['inf-details', profile?.id],
    queryFn: () => getInfluencerDetails(profile!.id),
    enabled: !!profile,
  });

  const update = useMutation({
    mutationFn: async (patch: Partial<InfluencerDetails>) => {
      await saveInfluencerDetails({ ...(data as InfluencerDetails), ...patch });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['inf-details', profile?.id] }),
  });

  if (!profile) return <Redirect href="/(auth)/welcome" />;
  if (profile.role !== 'influencer') return <Redirect href="/(client)" />;
  if (!data) return <Screen><PageHeader title="Verification" /></Screen>;

  const meta = STATUS_META[data.verification_status];
  const cnicDone = !!data.cnic_front_url && !!data.cnic_back_url;
  const canSubmit = cnicDone && data.platforms.length > 0;

  const pickImage = async (side: 'front' | 'back') => {
    setUploadError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    setUploading(side);
    try {
      const url = await uploadImage(result.assets[0].uri, 'cnic');
      update.mutate(side === 'front' ? { cnic_front_url: url } : { cnic_back_url: url });
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'Upload failed — please try again.');
    } finally {
      setUploading(null);
    }
  };

  const copyCode = async () => {
    await Clipboard.setStringAsync(data.verification_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Screen scroll>
      <PageHeader title="Verification" />

      {/* Status */}
      <Card style={{ backgroundColor: meta.bg, borderColor: meta.bg }}>
        <View style={styles.statusRow}>
          <Ionicons name={meta.icon} size={24} color={meta.color} />
          <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
        </View>
        {data.verification_status === 'pending' && (
          <Text style={[styles.statusSub, { color: meta.color }]}>
            Our team is reviewing your submission. This usually takes 1–2 days.
          </Text>
        )}
      </Card>

      {data.verification_status === 'verified' ? (
        <Card>
          <Subtitle>
            🎉 You're fully verified! Your profile now appears in search and you can receive
            orders and withdraw earnings.
          </Subtitle>
        </Card>
      ) : (
        <>
          {/* Step 1 — social account */}
          <Text style={styles.stepTitle}>Step 1 — Prove your social account</Text>
          <Card>
            <Subtitle>
              Add this code to your TikTok/Instagram bio (temporarily). We'll check your
              profile to confirm the account is yours. Make sure your handle is saved in
              your profile first.
            </Subtitle>
            <Pressable onPress={copyCode} style={styles.codeBox}>
              <Text style={styles.code}>{data.verification_code}</Text>
              <View style={styles.copyBtn}>
                <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={18} color={colors.primary} />
                <Text style={styles.copyText}>{copied ? 'Copied!' : 'Copy'}</Text>
              </View>
            </Pressable>
            {data.platforms.length === 0 && (
              <Pressable onPress={() => router.push('/edit-profile')}>
                <Text style={styles.warnLink}>
                  ⚠ No platforms added yet — add your TikTok/Instagram handle first →
                </Text>
              </Pressable>
            )}
          </Card>

          {/* Step 2 — identity */}
          <Text style={styles.stepTitle}>Step 2 — Identity (CNIC)</Text>
          <Card>
            <Subtitle>
              Upload both sides of your CNIC. Required for withdrawals and account safety.
              Your documents stay private — never shown to clients.
            </Subtitle>
            <View style={styles.cnicRow}>
              <CnicSlot
                label={uploading === 'front' ? 'Uploading...' : 'Front side'}
                uri={data.cnic_front_url}
                onPress={() => uploading === null && pickImage('front')}
              />
              <CnicSlot
                label={uploading === 'back' ? 'Uploading...' : 'Back side'}
                uri={data.cnic_back_url}
                onPress={() => uploading === null && pickImage('back')}
              />
            </View>
            {uploadError ? <Text style={styles.uploadError}>{uploadError}</Text> : null}
          </Card>

          {data.verification_status !== 'pending' && (
            <Button
              title="Submit for review"
              onPress={() => update.mutate({ verification_status: 'pending' })}
              loading={update.isPending}
              disabled={!canSubmit}
            />
          )}
          {!canSubmit && data.verification_status !== 'pending' && (
            <Text style={styles.hint}>
              Complete both steps to submit: add a platform handle + upload both CNIC sides.
            </Text>
          )}

          {isDemo && data.verification_status === 'pending' && (
            <Button
              title="Demo: simulate admin approval"
              variant="outline"
              onPress={() => update.mutate({ verification_status: 'verified' })}
            />
          )}
        </>
      )}
    </Screen>
  );
}

function CnicSlot({
  label,
  uri,
  onPress,
}: {
  label: string;
  uri: string | null;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.cnicSlot}>
      {uri ? (
        <Image source={{ uri }} style={styles.cnicImage} resizeMode="cover" />
      ) : (
        <View style={styles.cnicPlaceholder}>
          <Ionicons name="camera" size={26} color={colors.textMuted} />
        </View>
      )}
      <Text style={styles.cnicLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusText: {
    fontSize: font.h2,
    fontWeight: '800',
  },
  statusSub: {
    fontSize: font.small,
    fontWeight: '600',
  },
  stepTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  code: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
    color: colors.primaryDark,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  copyText: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.primary,
  },
  warnLink: {
    fontSize: font.small,
    color: colors.warning,
    fontWeight: '600',
  },
  cnicRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cnicSlot: {
    flex: 1,
    gap: spacing.xs,
  },
  cnicImage: {
    height: 100,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  cnicPlaceholder: {
    height: 100,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cnicLabel: {
    fontSize: font.small,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
  },
  hint: {
    fontSize: font.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
  uploadError: {
    fontSize: font.small,
    color: colors.danger,
  },
});
