import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, PageHeader, Screen, Subtitle, TextField } from '@/components/ui';
import { deleteService, listServices, newId, saveService } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';
import {
  INFLUENCER_COMMISSION,
  SERVICE_TYPE_LABELS,
  type Service,
  type ServiceType,
} from '@/types';

export default function ServiceForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const { data: services = [] } = useQuery({
    queryKey: ['services', profile?.id],
    queryFn: () => listServices(profile!.id),
    enabled: !!profile,
  });
  const editing = services.find((s) => s.id === id);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<ServiceType>('tiktok_video');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [deliveryDays, setDeliveryDays] = useState('3');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (editing && !loaded) {
      setTitle(editing.title);
      setType(editing.type);
      setDescription(editing.description);
      setPrice(String(editing.price));
      setDeliveryDays(String(editing.delivery_days));
      setActive(editing.active);
      setLoaded(true);
    }
  }, [editing, loaded]);

  const save = useMutation({
    mutationFn: async () => {
      const service: Service = {
        id: editing?.id ?? newId('svc'),
        influencer_id: profile!.id,
        title: title.trim(),
        type,
        description: description.trim(),
        price: Number(price),
        delivery_days: Number(deliveryDays) || 3,
        active,
      };
      await saveService(service);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services', profile?.id] });
      router.back();
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteService(editing!.id, profile!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services', profile?.id] });
      router.back();
    },
  });

  if (!profile) return <Redirect href="/(auth)/welcome" />;
  if (profile.role !== 'influencer') return <Redirect href="/(client)" />;

  const submit = () => {
    setError(null);
    if (title.trim().length < 5) return setError('Title must be at least 5 characters.');
    const p = Number(price);
    if (!p || p < 500) return setError('Price must be at least Rs 500.');
    save.mutate();
  };

  const numericPrice = Number(price) || 0;

  return (
    <Screen scroll>
      <PageHeader title={editing ? 'Edit service' : 'New service'} />

      <TextField
        label="Title"
        placeholder='e.g. "1 dedicated TikTok video"'
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.sectionTitle}>Service type</Text>
      <View style={styles.chips}>
        {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((t) => {
          const on = type === t;
          return (
            <Pressable key={t} onPress={() => setType(t)} style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>
                {SERVICE_TYPE_LABELS[t]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TextField
        label="Description"
        placeholder="What exactly is included? Script? Revisions? Post stays live for 30 days?"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        style={styles.multiline}
      />

      <TextField
        label="Price (PKR)"
        placeholder="e.g. 15000"
        value={price}
        onChangeText={(t) => setPrice(t.replace(/\D/g, ''))}
        keyboardType="number-pad"
      />

      {numericPrice > 0 && (
        <Card style={styles.earnCard}>
          <Text style={styles.earnText}>
            You receive:{' '}
            <Text style={styles.earnAmount}>
              Rs {Math.round(numericPrice * (1 - INFLUENCER_COMMISSION)).toLocaleString()}
            </Text>{' '}
            (after 10% platform fee)
          </Text>
        </Card>
      )}

      <TextField
        label="Delivery time (days)"
        placeholder="3"
        value={deliveryDays}
        onChangeText={(t) => setDeliveryDays(t.replace(/\D/g, ''))}
        keyboardType="number-pad"
      />

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.switchLabel}>Active</Text>
          <Subtitle>Inactive services are hidden from clients.</Subtitle>
        </View>
        <Switch
          value={active}
          onValueChange={setActive}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        title={editing ? 'Save changes' : 'Create service'}
        onPress={submit}
        loading={save.isPending}
      />
      {editing && (
        <Button
          title="Delete service"
          variant="outline"
          onPress={() => remove.mutate()}
          loading={remove.isPending}
          style={styles.deleteBtn}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: font.h2,
    fontWeight: '700',
    color: colors.text,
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
  multiline: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: spacing.sm,
  },
  earnCard: {
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
  },
  earnText: {
    fontSize: font.small,
    color: '#166534',
    fontWeight: '600',
  },
  earnAmount: {
    fontSize: font.body,
    fontWeight: '800',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  switchLabel: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  error: {
    color: colors.danger,
    fontSize: font.small,
  },
  deleteBtn: {
    borderColor: colors.danger,
  },
});
