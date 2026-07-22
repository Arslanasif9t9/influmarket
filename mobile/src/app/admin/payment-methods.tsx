import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, PageHeader, Screen, Subtitle, TextField } from '@/components/ui';
import {
  adminDeletePaymentMethod,
  adminListPaymentMethods,
  adminSavePaymentMethod,
  adminSetPaymentMethodActive,
  newId,
} from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  type PaymentMethodType,
} from '@/types';

const TYPES = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethodType[];

export default function AdminPaymentMethods() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<PaymentMethod | 'new' | null>(null);

  const { data: methods = [] } = useQuery({
    queryKey: ['admin-payment-methods'],
    queryFn: adminListPaymentMethods,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-payment-methods'] });
    queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
  };

  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      adminSetPaymentMethodActive(id, active),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminDeletePaymentMethod(id),
    onSuccess: invalidate,
  });

  return (
    <Screen scroll>
      <PageHeader title="Payment methods" />
      <Subtitle>
        Accounts shown to clients at checkout. Only ACTIVE methods are visible to users —
        toggle any on/off, edit anytime.
      </Subtitle>

      {methods.map((m) => (
        <Card key={m.id}>
          <View style={styles.row}>
            <View style={styles.iconBox}>
              <Ionicons
                name={m.method_type === 'bank' ? 'business' : 'phone-portrait'}
                size={20}
                color={colors.primary}
              />
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={styles.type}>
                {PAYMENT_METHOD_LABELS[m.method_type]}
                {m.bank_name ? ` · ${m.bank_name}` : ''}
              </Text>
              <Text style={styles.number}>{m.account_number}</Text>
              <Text style={styles.title}>{m.account_title}</Text>
              {m.iban ? <Text style={styles.iban}>IBAN: {m.iban}</Text> : null}
            </View>
            <Switch
              value={m.active}
              onValueChange={(v) => toggle.mutate({ id: m.id, active: v })}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
          <View style={styles.actionsRow}>
            <Pressable onPress={() => setEditing(m)} style={styles.actionLink}>
              <Ionicons name="pencil" size={14} color={colors.primary} />
              <Text style={styles.actionText}>Edit</Text>
            </Pressable>
            <Pressable onPress={() => remove.mutate(m.id)} style={styles.actionLink}>
              <Ionicons name="trash" size={14} color={colors.danger} />
              <Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text>
            </Pressable>
            {!m.active && <Text style={styles.hiddenNote}>hidden from users</Text>}
          </View>
        </Card>
      ))}

      {editing ? (
        <MethodForm
          method={editing === 'new' ? null : editing}
          onDone={() => {
            setEditing(null);
            invalidate();
          }}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <Button title="+ Add payment method" onPress={() => setEditing('new')} />
      )}
    </Screen>
  );
}

function MethodForm({
  method,
  onDone,
  onCancel,
}: {
  method: PaymentMethod | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState<PaymentMethodType>(method?.method_type ?? 'easypaisa');
  const [accountTitle, setAccountTitle] = useState(method?.account_title ?? '');
  const [accountNumber, setAccountNumber] = useState(method?.account_number ?? '');
  const [bankName, setBankName] = useState(method?.bank_name ?? '');
  const [iban, setIban] = useState(method?.iban ?? '');
  const [active, setActive] = useState(method?.active ?? true);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () =>
      adminSavePaymentMethod({
        id: method?.id ?? newId('pm'),
        method_type: type,
        account_title: accountTitle.trim(),
        account_number: accountNumber.trim(),
        bank_name: type === 'bank' ? bankName.trim() || null : null,
        iban: iban.trim() || null,
        active,
        sort_order: method?.sort_order ?? 0,
        created_at: method?.created_at ?? new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }),
    onSuccess: onDone,
  });

  const submit = () => {
    setError(null);
    if (accountTitle.trim().length < 3) return setError('Enter the account holder name.');
    if (accountNumber.trim().length < 8) return setError('Enter the full account/wallet number.');
    if (type === 'bank' && bankName.trim().length < 3) return setError('Enter the bank name.');
    save.mutate();
  };

  return (
    <Card>
      <Text style={styles.formTitle}>{method ? 'Edit method' : 'New payment method'}</Text>

      <View style={styles.chips}>
        {TYPES.map((t) => (
          <Pressable
            key={t}
            onPress={() => setType(t)}
            style={[styles.chip, type === t && styles.chipOn]}
          >
            <Text style={[styles.chipText, type === t && styles.chipTextOn]}>
              {PAYMENT_METHOD_LABELS[t]}
            </Text>
          </Pressable>
        ))}
      </View>

      <TextField
        label="Account holder name"
        placeholder="e.g. Arslan Ahmad"
        value={accountTitle}
        onChangeText={setAccountTitle}
      />
      <TextField
        label={type === 'bank' ? 'Account number' : 'Wallet number'}
        placeholder={type === 'bank' ? '0000-0000-0000' : '03xxxxxxxxx'}
        value={accountNumber}
        onChangeText={setAccountNumber}
      />
      {type === 'bank' && (
        <TextField
          label="Bank name"
          placeholder="e.g. Meezan Bank"
          value={bankName}
          onChangeText={setBankName}
        />
      )}
      <TextField
        label="IBAN (optional)"
        placeholder="PK00XXXX..."
        value={iban}
        onChangeText={setIban}
        autoCapitalize="characters"
      />

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Active (visible to users)</Text>
        <Switch
          value={active}
          onValueChange={setActive}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        title={method ? 'Save changes' : 'Add method'}
        onPress={submit}
        loading={save.isPending}
      />
      <Button title="Cancel" variant="ghost" onPress={onCancel} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  type: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  number: {
    fontSize: font.h2,
    fontWeight: '800',
    color: colors.text,
  },
  title: {
    fontSize: font.small,
    color: colors.textMuted,
    fontWeight: '600',
  },
  iban: {
    fontSize: 11,
    color: colors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  actionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionText: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.primary,
  },
  hiddenNote: {
    fontSize: 11,
    color: colors.warning,
    fontWeight: '600',
    marginLeft: 'auto',
  },
  formTitle: {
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    fontSize: font.body,
    fontWeight: '700',
    color: colors.text,
  },
  error: {
    fontSize: font.small,
    color: colors.danger,
  },
});
