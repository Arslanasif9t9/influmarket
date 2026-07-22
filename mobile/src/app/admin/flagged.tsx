import { useQuery } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/screens';
import { Card, PageHeader, Screen, Subtitle } from '@/components/ui';
import { adminListFlaggedMessages } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';

export default function AdminFlagged() {
  const { data: flagged = [] } = useQuery({
    queryKey: ['admin-flagged'],
    queryFn: adminListFlaggedMessages,
  });

  return (
    <Screen scroll style={{ flexGrow: 1 }}>
      <PageHeader title="Flagged messages" />
      <Subtitle>
        Messages where contact info was detected and masked. Repeated offenders should be
        warned, then banned (see PLANNING.md §3).
      </Subtitle>

      {flagged.length === 0 ? (
        <View style={{ flex: 1, minHeight: 350 }}>
          <EmptyState
            icon="shield-checkmark-outline"
            title="All clean"
            message="No contact-info sharing attempts detected."
          />
        </View>
      ) : (
        flagged.map(({ message, conversation }) => (
          <Card key={message.id}>
            <View style={styles.headRow}>
              <Text style={styles.sender}>from: {message.sender_id}</Text>
              <Text style={styles.time}>
                {new Date(message.created_at).toLocaleString()}
              </Text>
            </View>
            {conversation && (
              <Text style={styles.convMeta}>
                conversation: {conversation.client_name} ↔ {conversation.influencer_name}
              </Text>
            )}
            <View style={styles.messageBox}>
              <Text style={styles.messageText}>{message.body}</Text>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sender: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.text,
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
  },
  convMeta: {
    fontSize: font.small,
    color: colors.textMuted,
  },
  messageBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  messageText: {
    fontSize: font.small,
    color: '#991B1B',
    lineHeight: 19,
  },
});
