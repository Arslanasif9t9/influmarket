import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen, Subtitle, Title } from '@/components/ui';
import { colors, font, radius, spacing } from '@/lib/theme';
import type { Role } from '@/types';

export default function Welcome() {
  const router = useRouter();

  const choose = (role: Role) =>
    router.push({ pathname: '/(auth)/sign-up', params: { role } });

  return (
    <Screen style={styles.container}>
      <View style={styles.hero}>
        <View style={styles.logoBadge}>
          <Ionicons name="megaphone" size={40} color={colors.white} />
        </View>
        <Title style={styles.centerText}>InfluMarket</Title>
        <Subtitle style={styles.centerText}>
          Pakistan's influencer marketplace.{'\n'}
          Verified creators. Secure payments. Real results.
        </Subtitle>
      </View>

      <View style={styles.roles}>
        <RoleCard
          icon="briefcase"
          title="I'm a Client"
          description="Promote my brand, app or business with verified influencers"
          onPress={() => choose('client')}
        />
        <RoleCard
          icon="star"
          title="I'm an Influencer"
          description="Get paid brand deals — payment secured before you start"
          onPress={() => choose('influencer')}
        />
      </View>

      <View>
        <Pressable onPress={() => router.push('/(auth)/sign-in')} style={styles.signInLink}>
          <Text style={styles.signInText}>
            Already have an account? <Text style={styles.signInAccent}>Sign in</Text>
          </Text>
        </Pressable>
        <Pressable onPress={() => router.push('/admin')} style={styles.adminLink}>
          <Text style={styles.adminText}>Team access</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

function RoleCard({
  icon,
  title,
  description,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.roleCard, pressed && styles.roleCardPressed]}
    >
      <View style={styles.roleIcon}>
        <Ionicons name={icon} size={26} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.roleTitle}>{title}</Text>
        <Text style={styles.roleDesc}>{description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'space-between',
    paddingBottom: spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xxl,
  },
  logoBadge: {
    width: 84,
    height: 84,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  roles: {
    gap: spacing.md,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  roleCardPressed: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  roleIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
  },
  roleDesc: {
    fontSize: font.small,
    color: colors.textMuted,
    lineHeight: 18,
  },
  signInLink: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  signInText: {
    fontSize: font.body,
    color: colors.textMuted,
  },
  signInAccent: {
    color: colors.primary,
    fontWeight: '700',
  },
  adminLink: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  adminText: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
