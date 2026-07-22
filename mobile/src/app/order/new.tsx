import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, PageHeader, Screen, Subtitle, TextField } from '@/components/ui';
import { createOrder, getInfluencerListing, newId } from '@/lib/repo';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import { SERVICE_TYPE_LABELS, orderFees, type Order } from '@/types';

export default function NewOrder() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile, isDemo } = useAuth();
  const { influencerId, serviceId } = useLocalSearchParams<{
    influencerId: string;
    serviceId: string;
  }>();

  const { data: listing } = useQuery({
    queryKey: ['influencer', influencerId],
    queryFn: () => getInfluencerListing(influencerId!),
    enabled: !!influencerId,
  });

  const [requirements, setRequirements] = useState('');
  const [error, setError] = useState<string | null>(null);

  const service = listing?.services.find((s) => s.id === serviceId);

  const place = useMutation({
    mutationFn: async () => {
      const fees = orderFees(service!.price);
      const order: Order = {
        id: newId('ord'),
        client_id: profile!.id,
        client_name: profile!.full_name,
        influencer_id: listing!.id,
        influencer_name: listing!.full_name,
        service_id: service!.id,
        service_title: service!.title,
        service_type: service!.type,
        price: service!.price,
        client_fee: fees.clientFee,
        commission: fees.commission,
        influencer_earning: fees.influencerEarning,
        // Real mode: manual payment must be confirmed by admin first.
        // Demo mode: escrow is simulated instantly.
        status: isSupabaseConfigured ? 'awaiting_payment' : 'awaiting_acceptance',
        receipt_url: null,
        requirements: requirements.trim(),
        delivery_link: null,
        delivery_note: null,
        delivery_days: service!.delivery_days,
        created_at: new Date().toISOString(),
        accepted_at: null,
        delivered_at: null,
        completed_at: null,
      };
      await createOrder(order);
      return order.id;
    },
    onSuccess: (orderId) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      router.replace({ pathname: '/order/[id]', params: { id: orderId } });
    },
  });

  if (!profile) return <Redirect href="/(auth)/welcome" />;
  if (profile.role !== 'client') return <Redirect href="/(influencer)" />;

  if (!listing || !service) {
    return (
      <Screen>
        <PageHeader title="Checkout" />
      </Screen>
    );
  }

  const fees = orderFees(service.price);

  const submit = () => {
    setError(null);
    if (requirements.trim().length < 20) {
      return setError('Please describe your requirements in at least 20 characters — it helps the influencer deliver exactly what you want.');
    }
    place.mutate();
  };

  return (
    <Screen scroll>
      <PageHeader title="Checkout" />

      {/* Order summary */}
      <Card>
        <Text style={styles.serviceTitle}>{service.title}</Text>
        <Text style={styles.serviceMeta}>
          {SERVICE_TYPE_LABELS[service.type]} · by {listing.full_name} ·{' '}
          {service.delivery_days} day delivery
        </Text>
      </Card>

      {/* Requirements */}
      <TextField
        label="Your requirements (brief for the influencer)"
        placeholder="What should the video promote? Key points to mention, links, hashtags, discount codes..."
        value={requirements}
        onChangeText={setRequirements}
        multiline
        numberOfLines={5}
        style={styles.multiline}
      />

      {/* Price breakdown */}
      <Card>
        <PriceRow label="Service price" value={service.price} />
        <PriceRow label="Payment protection fee (5%)" value={fees.clientFee} />
        <View style={styles.dividerLine} />
        <PriceRow label="Total" value={fees.clientTotal} bold />
      </Card>

      {/* Escrow explainer */}
      <Card style={styles.escrowCard}>
        <Ionicons name="lock-closed" size={20} color={colors.success} />
        <Text style={styles.escrowText}>
          Your payment is held safely in escrow. The influencer only receives it AFTER you
          approve the delivered promotion. Not delivered? Full refund.
        </Text>
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        title={
          isDemo
            ? `Pay Rs ${fees.clientTotal.toLocaleString()} (demo escrow)`
            : `Pay Rs ${fees.clientTotal.toLocaleString()} into escrow`
        }
        onPress={submit}
        loading={place.isPending}
      />
      {isDemo && (
        <Text style={styles.demoHint}>
          Demo mode: payment is simulated. Real payment gateway arrives in Milestone 8.
        </Text>
      )}
    </Screen>
  );
}

function PriceRow({ label, value, bold = false }: { label: string; value: number; bold?: boolean }) {
  return (
    <View style={styles.priceRow}>
      <Text style={[styles.priceLabel, bold && styles.priceBold]}>{label}</Text>
      <Text style={[styles.priceValue, bold && styles.priceBold]}>
        Rs {value.toLocaleString()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  serviceTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
  },
  serviceMeta: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  multiline: {
    height: 120,
    textAlignVertical: 'top',
    paddingTop: spacing.sm,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: font.body,
    color: colors.textMuted,
  },
  priceValue: {
    fontSize: font.body,
    color: colors.text,
    fontWeight: '600',
  },
  priceBold: {
    fontWeight: '800',
    color: colors.text,
    fontSize: font.h2,
  },
  dividerLine: {
    height: 1,
    backgroundColor: colors.border,
  },
  escrowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
  },
  escrowText: {
    flex: 1,
    fontSize: font.small,
    color: '#166534',
    fontWeight: '600',
    lineHeight: 19,
  },
  error: {
    color: colors.danger,
    fontSize: font.small,
  },
  demoHint: {
    fontSize: font.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
