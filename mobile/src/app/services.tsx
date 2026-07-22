import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Redirect, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/screens';
import { Button, Card, PageHeader, Screen } from '@/components/ui';
import { listServices } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import { INFLUENCER_COMMISSION, SERVICE_TYPE_LABELS } from '@/types';

export default function Services() {
  const router = useRouter();
  const { profile } = useAuth();

  const { data: services = [] } = useQuery({
    queryKey: ['services', profile?.id],
    queryFn: () => listServices(profile!.id),
    enabled: !!profile,
  });

  if (!profile) return <Redirect href="/(auth)/welcome" />;
  if (profile.role !== 'influencer') return <Redirect href="/(client)" />;

  return (
    <Screen scroll style={{ flexGrow: 1 }}>
      <PageHeader title="My services" />

      {services.length === 0 ? (
        <View style={{ flex: 1, minHeight: 300 }}>
          <EmptyState
            icon="pricetags-outline"
            title="No services yet"
            message={'Create your first service package — for example:\n"1 TikTok video — Rs 15,000"'}
          />
        </View>
      ) : (
        services.map((s) => (
          <Pressable
            key={s.id}
            onPress={() => router.push({ pathname: '/service-form', params: { id: s.id } })}
          >
            <Card>
              <View style={styles.row}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.title}>{s.title}</Text>
                  <Text style={styles.type}>{SERVICE_TYPE_LABELS[s.type]}</Text>
                  <Text style={styles.meta}>
                    {s.delivery_days} day delivery ·{' '}
                    <Text style={styles.earn}>
                      you receive Rs {Math.round(s.price * (1 - INFLUENCER_COMMISSION)).toLocaleString()}
                    </Text>
                  </Text>
                </View>
                <View style={styles.priceCol}>
                  <Text style={styles.price}>Rs {s.price.toLocaleString()}</Text>
                  {!s.active && <Text style={styles.paused}>paused</Text>}
                </View>
              </View>
            </Card>
          </Pressable>
        ))
      )}

      <Button
        title="+ Add service"
        onPress={() => router.push('/service-form')}
        style={{ marginTop: spacing.sm }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  type: {
    fontSize: font.small,
    color: colors.primary,
    fontWeight: '600',
  },
  meta: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  earn: {
    color: colors.success,
    fontWeight: '600',
  },
  priceCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  price: {
    fontSize: font.h2,
    fontWeight: '800',
    color: colors.text,
  },
  paused: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.warning,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
});
