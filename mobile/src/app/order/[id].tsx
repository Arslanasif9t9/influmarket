import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, PageHeader, Screen, Subtitle, TextField } from '@/components/ui';
import {
  createReview,
  getMyReview,
  getOrder,
  listActivePaymentMethods,
  newId,
  transitionOrder,
  updateOrder,
} from '@/lib/repo';
import { uploadImage } from '@/lib/upload';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import {
  AUTO_APPROVE_DAYS,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  SERVICE_TYPE_LABELS,
  type Order,
  type OrderStatus,
  type PaymentMethod,
} from '@/types';

export default function OrderDetail() {
  const queryClient = useQueryClient();
  const { profile, isDemo } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: order } = useQuery({
    queryKey: ['order', id],
    queryFn: () => getOrder(id!),
    enabled: !!id,
  });

  const [deliveryLink, setDeliveryLink] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['order', id] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
  };

  const move = useMutation({
    mutationFn: (status: OrderStatus) => transitionOrder(id!, status),
    onSuccess: refresh,
  });

  const deliver = useMutation({
    mutationFn: async () => {
      await updateOrder(id!, {
        status: 'delivered',
        delivered_at: new Date().toISOString(),
        delivery_link: deliveryLink.trim(),
        delivery_note: deliveryNote.trim(),
      });
    },
    onSuccess: refresh,
  });

  if (!profile) return <Redirect href="/(auth)/welcome" />;

  if (!order) {
    return (
      <Screen>
        <PageHeader title="Order" />
      </Screen>
    );
  }

  const isClient = order.client_id === profile.id;
  const isInfluencer = order.influencer_id === profile.id;
  const meta = ORDER_STATUS_META[order.status];

  const submitDelivery = () => {
    setError(null);
    if (!/^https?:\/\/\S+$/.test(deliveryLink.trim())) {
      return setError('Please paste the full link to the live post (starting with http/https).');
    }
    deliver.mutate();
  };

  return (
    <Screen scroll>
      <PageHeader title={`Order #${order.id.slice(-6).toUpperCase()}`} />

      {/* Status */}
      <Card style={{ backgroundColor: meta.bg, borderColor: meta.bg }}>
        <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
        {order.status === 'delivered' && isClient && (
          <Text style={[styles.statusSub, { color: meta.color }]}>
            Review the delivery below. If you don't respond within {AUTO_APPROVE_DAYS} days,
            the order auto-approves.
          </Text>
        )}
        {order.status === 'awaiting_acceptance' && isInfluencer && (
          <Text style={[styles.statusSub, { color: meta.color }]}>
            Payment is already secured in escrow. Accept to start working.
          </Text>
        )}
      </Card>

      {/* Summary */}
      <Card>
        <Text style={styles.serviceTitle}>{order.service_title}</Text>
        <Text style={styles.metaLine}>
          {SERVICE_TYPE_LABELS[order.service_type]} · {order.delivery_days} day delivery
        </Text>
        <View style={styles.partiesRow}>
          <Text style={styles.party}>
            <Text style={styles.partyLabel}>Client: </Text>
            {order.client_name}
          </Text>
          <Text style={styles.party}>
            <Text style={styles.partyLabel}>Influencer: </Text>
            {order.influencer_name}
          </Text>
        </View>
      </Card>

      {/* Money */}
      <Card>
        <MoneyRow label="Service price" value={order.price} />
        {isClient && <MoneyRow label="Protection fee (5%)" value={order.client_fee} />}
        {isClient && <MoneyRow label="Total paid (in escrow)" value={order.price + order.client_fee} bold />}
        {isInfluencer && <MoneyRow label="Platform commission (10%)" value={-order.commission} />}
        {isInfluencer && <MoneyRow label="You earn" value={order.influencer_earning} bold green />}
      </Card>

      {/* Brief */}
      <Text style={styles.sectionTitle}>Client's brief</Text>
      <Card>
        <Subtitle>{order.requirements || 'No requirements provided.'}</Subtitle>
      </Card>

      {/* Delivery proof */}
      {(order.status === 'delivered' || order.status === 'completed' || order.status === 'disputed') &&
        order.delivery_link && (
          <>
            <Text style={styles.sectionTitle}>Delivery proof</Text>
            <Card>
              <View style={styles.proofRow}>
                <Ionicons name="link" size={16} color={colors.primary} />
                <Text style={styles.proofLink} numberOfLines={2}>
                  {order.delivery_link}
                </Text>
              </View>
              {order.delivery_note ? <Subtitle>{order.delivery_note}</Subtitle> : null}
            </Card>
          </>
        )}

      {/* ============ Manual payment (awaiting_payment) ============ */}
      {order.status === 'awaiting_payment' && isClient && (
        <PaymentBlock order={order} onRefresh={refresh} />
      )}
      {order.status === 'awaiting_payment' && isInfluencer && (
        <Card>
          <Subtitle>
            New order request — it activates once the client's payment is confirmed and
            secured in escrow.
          </Subtitle>
        </Card>
      )}

      {/* ============ Influencer actions ============ */}
      {isInfluencer && order.status === 'awaiting_acceptance' && (
        <View style={styles.actions}>
          <Button title="Accept order" onPress={() => move.mutate('active')} loading={move.isPending} />
          <Button title="Decline (client gets refund)" variant="outline" onPress={() => move.mutate('declined')} />
        </View>
      )}

      {isInfluencer && (order.status === 'active' || order.status === 'revision') && (
        <>
          <Text style={styles.sectionTitle}>
            {order.status === 'revision' ? 'Submit revised delivery' : 'Submit delivery'}
          </Text>
          <TextField
            label="Link to the live post"
            placeholder="https://www.tiktok.com/@you/video/..."
            value={deliveryLink}
            onChangeText={setDeliveryLink}
            autoCapitalize="none"
          />
          <TextField
            label="Note for the client (optional)"
            placeholder="Posted! Also added your discount code in the caption."
            value={deliveryNote}
            onChangeText={setDeliveryNote}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button title="Submit delivery proof" onPress={submitDelivery} loading={deliver.isPending} />
        </>
      )}

      {/* ============ Client actions ============ */}
      {isClient && (order.status === 'awaiting_acceptance' || order.status === 'awaiting_payment') && (
        <Button
          title={
            order.status === 'awaiting_payment'
              ? 'Cancel order'
              : 'Cancel order (full refund)'
          }
          variant="outline"
          onPress={() => move.mutate('cancelled')}
          loading={move.isPending}
        />
      )}

      {isClient && order.status === 'delivered' && (
        <View style={styles.actions}>
          <Button title="Approve — release payment" onPress={() => move.mutate('completed')} loading={move.isPending} />
          <Button title="Request revision" variant="outline" onPress={() => move.mutate('revision')} />
          <Button title="Open dispute" variant="ghost" onPress={() => move.mutate('disputed')} />
        </View>
      )}

      {order.status === 'completed' && (
        <>
          <Card style={styles.doneCard}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={styles.doneText}>
              {isInfluencer
                ? `Rs ${order.influencer_earning.toLocaleString()} released to your wallet.`
                : 'Order completed. Payment released to the influencer.'}
            </Text>
          </Card>
          {(isClient || isInfluencer) && <ReviewBlock order={order} myId={profile.id} myName={profile.full_name} />}
        </>
      )}

      {order.status === 'disputed' && (
        <Card style={styles.disputeCard}>
          <Ionicons name="alert-circle" size={20} color={colors.danger} />
          <Text style={styles.disputeText}>
            Our team will review the delivery proof and decide within 48 hours.
          </Text>
        </Card>
      )}

      {/* ============ Demo simulation controls ============ */}
      {isDemo && (
        <DemoControls
          order={order}
          isClient={isClient}
          isInfluencer={isInfluencer}
          onTransition={(s) => move.mutate(s)}
          onSimulateDelivery={async () => {
            await updateOrder(order.id, {
              status: 'delivered',
              delivered_at: new Date().toISOString(),
              delivery_link: 'https://www.tiktok.com/@demo/video/123456789',
              delivery_note: 'Demo delivery — video is live! Discount code added in caption.',
            });
            refresh();
          }}
        />
      )}
    </Screen>
  );
}

function PaymentBlock({ order, onRefresh }: { order: Order; onRefresh: () => void }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: methods = [], isLoading } = useQuery({
    queryKey: ['payment-methods', 'active'],
    queryFn: listActivePaymentMethods,
  });

  const copyNumber = async (m: PaymentMethod) => {
    await Clipboard.setStringAsync(m.account_number);
    setCopiedId(m.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const pickReceipt = async () => {
    setUploadError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    setUploading(true);
    try {
      const url = await uploadImage(result.assets[0].uri, 'receipts');
      await updateOrder(order.id, { receipt_url: url });
      onRefresh();
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'Upload failed — please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <Text style={styles.sectionTitle}>Complete your payment</Text>
      <Card>
        <Text style={styles.payAmount}>
          Send Rs {(order.price + order.client_fee).toLocaleString()} to any account below:
        </Text>

        {!isLoading && methods.length === 0 && (
          <Card style={styles.disputeCard}>
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={styles.disputeText}>
              Payments temporarily unavailable — please contact support.
            </Text>
          </Card>
        )}

        {methods.map((m) => (
          <View key={m.id} style={styles.methodCard}>
            <View style={styles.methodIcon}>
              <Ionicons
                name={m.method_type === 'bank' ? 'business' : 'phone-portrait'}
                size={20}
                color={colors.primary}
              />
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={styles.methodType}>
                {PAYMENT_METHOD_LABELS[m.method_type]}
                {m.bank_name ? ` · ${m.bank_name}` : ''}
              </Text>
              <Text style={styles.methodNumber}>{m.account_number}</Text>
              <Text style={styles.methodTitle}>{m.account_title}</Text>
              {m.iban ? <Text style={styles.methodIban}>IBAN: {m.iban}</Text> : null}
            </View>
            <Pressable onPress={() => copyNumber(m)} style={styles.copyBtn} hitSlop={8}>
              <Ionicons
                name={copiedId === m.id ? 'checkmark' : 'copy-outline'}
                size={18}
                color={colors.primary}
              />
              <Text style={styles.copyText}>{copiedId === m.id ? 'Copied' : 'Copy'}</Text>
            </Pressable>
          </View>
        ))}

        <Subtitle>
          After the transfer, upload your receipt below. Our team confirms it (usually
          within a few hours) and your order goes live in escrow.
        </Subtitle>

        {order.receipt_url ? (
          <>
            <Image source={{ uri: order.receipt_url }} style={styles.receiptImage} />
            <Card style={styles.doneCard}>
              <Ionicons name="time" size={18} color={colors.success} />
              <Text style={styles.doneText}>Receipt submitted — payment under review.</Text>
            </Card>
          </>
        ) : (
          <>
            {uploadError ? <Text style={styles.error}>{uploadError}</Text> : null}
            <Button
              title={uploading ? 'Uploading receipt...' : 'Upload payment receipt'}
              onPress={pickReceipt}
              loading={uploading}
              disabled={methods.length === 0}
            />
          </>
        )}
      </Card>
    </>
  );
}

function ReviewBlock({
  order,
  myId,
  myName,
}: {
  order: Order;
  myId: string;
  myName: string;
}) {
  const queryClient = useQueryClient();
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');

  const { data: existing, isLoading } = useQuery({
    queryKey: ['my-review', order.id, myId],
    queryFn: () => getMyReview(order.id, myId),
  });

  const toId = myId === order.client_id ? order.influencer_id : order.client_id;

  const submit = useMutation({
    mutationFn: () =>
      createReview({
        id: newId('rev'),
        order_id: order.id,
        from_id: myId,
        from_name: myName,
        to_id: toId,
        stars,
        text: text.trim(),
        created_at: new Date().toISOString(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-review', order.id, myId] });
      queryClient.invalidateQueries({ queryKey: ['reviews', toId] });
    },
  });

  if (isLoading) return null;

  if (existing) {
    return (
      <Card>
        <Text style={styles.reviewTitle}>Your review</Text>
        <Stars value={existing.stars} />
        {existing.text ? <Subtitle>{existing.text}</Subtitle> : null}
      </Card>
    );
  }

  return (
    <Card>
      <Text style={styles.reviewTitle}>
        Rate {myId === order.client_id ? order.influencer_name : order.client_name}
      </Text>
      <Stars value={stars} onChange={setStars} />
      <TextField
        label="Review (optional)"
        placeholder="How was the experience?"
        value={text}
        onChangeText={setText}
      />
      <Button
        title="Submit review"
        onPress={() => submit.mutate()}
        loading={submit.isPending}
        disabled={stars === 0}
      />
    </Card>
  );
}

export function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Text
          key={n}
          onPress={onChange ? () => onChange(n) : undefined}
          style={[styles.star, { color: n <= value ? '#F59E0B' : colors.border }]}
        >
          ★
        </Text>
      ))}
    </View>
  );
}

function DemoControls({
  order,
  isClient,
  isInfluencer,
  onTransition,
  onSimulateDelivery,
}: {
  order: Order;
  isClient: boolean;
  isInfluencer: boolean;
  onTransition: (s: OrderStatus) => void;
  onSimulateDelivery: () => void;
}) {
  const controls: { label: string; action: () => void }[] = [];

  if (isClient) {
    if (order.status === 'awaiting_acceptance')
      controls.push({ label: 'Demo: influencer accepts', action: () => onTransition('active') });
    if (order.status === 'active' || order.status === 'revision')
      controls.push({ label: 'Demo: influencer delivers', action: onSimulateDelivery });
  }
  if (isInfluencer && order.status === 'delivered') {
    controls.push({ label: 'Demo: client approves', action: () => onTransition('completed') });
  }

  if (controls.length === 0) return null;

  return (
    <View style={styles.demoBox}>
      <Text style={styles.demoTitle}>🧪 Demo controls (other side's actions)</Text>
      {controls.map((c) => (
        <Button key={c.label} title={c.label} variant="outline" onPress={c.action} />
      ))}
    </View>
  );
}

function MoneyRow({
  label,
  value,
  bold = false,
  green = false,
}: {
  label: string;
  value: number;
  bold?: boolean;
  green?: boolean;
}) {
  return (
    <View style={styles.moneyRow}>
      <Text style={[styles.moneyLabel, bold && styles.moneyBold]}>{label}</Text>
      <Text
        style={[
          styles.moneyValue,
          bold && styles.moneyBold,
          green && { color: colors.success },
        ]}
      >
        Rs {Math.abs(value).toLocaleString()}
        {value < 0 ? ' −' : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statusText: {
    fontSize: font.h2,
    fontWeight: '800',
  },
  statusSub: {
    fontSize: font.small,
    fontWeight: '600',
    lineHeight: 18,
  },
  serviceTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
  },
  metaLine: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  partiesRow: {
    gap: 2,
  },
  party: {
    fontSize: font.small,
    color: colors.text,
  },
  partyLabel: {
    color: colors.textMuted,
  },
  sectionTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  moneyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  moneyLabel: {
    fontSize: font.body,
    color: colors.textMuted,
  },
  moneyValue: {
    fontSize: font.body,
    fontWeight: '600',
    color: colors.text,
  },
  moneyBold: {
    fontWeight: '800',
    color: colors.text,
  },
  proofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  proofLink: {
    flex: 1,
    fontSize: font.small,
    color: colors.primary,
    fontWeight: '600',
  },
  actions: {
    gap: spacing.sm,
  },
  doneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
  },
  doneText: {
    flex: 1,
    fontSize: font.small,
    color: '#166534',
    fontWeight: '600',
  },
  disputeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  disputeText: {
    flex: 1,
    fontSize: font.small,
    color: '#991B1B',
    fontWeight: '600',
  },
  demoBox: {
    gap: spacing.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  demoTitle: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.textMuted,
  },
  error: {
    color: colors.danger,
    fontSize: font.small,
  },
  reviewTitle: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  payAmount: {
    fontSize: font.h2,
    fontWeight: '800',
    color: colors.text,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  methodIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodType: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  methodNumber: {
    fontSize: font.h2,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: 0.5,
  },
  methodTitle: {
    fontSize: font.small,
    color: colors.textMuted,
    fontWeight: '600',
  },
  methodIban: {
    fontSize: 11,
    color: colors.textMuted,
  },
  copyBtn: {
    alignItems: 'center',
    gap: 2,
  },
  copyText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  receiptImage: {
    height: 160,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  starsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  star: {
    fontSize: 30,
    lineHeight: 34,
  },
});
