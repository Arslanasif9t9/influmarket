import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui';
import { getConversation, listMessages, sendMessage } from '@/lib/repo';
import { colors, font, radius, spacing } from '@/lib/theme';
import { useAuth } from '@/stores/auth';

export default function ChatThread() {
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const scrollRef = useRef<ScrollView>(null);

  const { data: conversation } = useQuery({
    queryKey: ['conversation', id],
    queryFn: () => getConversation(id!),
    enabled: !!id,
  });
  const { data: messages = [] } = useQuery({
    queryKey: ['messages', id],
    queryFn: () => listMessages(id!),
    enabled: !!id,
    refetchInterval: 2_500,
  });

  const [draft, setDraft] = useState('');
  const [warning, setWarning] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: () =>
      sendMessage({ conversationId: id!, senderId: profile!.id, body: draft.trim() }),
    onSuccess: (violations) => {
      setDraft('');
      if (violations.length > 0) {
        setWarning(
          `⚠ ${violations.join(', ')} hidden. Sharing contact details is against the rules — repeated attempts can lead to a ban.`,
        );
      } else {
        setWarning(null);
      }
      queryClient.invalidateQueries({ queryKey: ['messages', id] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    },
  });

  if (!profile) return <Redirect href="/(auth)/welcome" />;

  const otherName = conversation
    ? profile.id === conversation.client_id
      ? conversation.influencer_name
      : conversation.client_name
    : '';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <PageHeader title={otherName} />
        </View>

        {/* Safety banner */}
        <View style={styles.safetyBanner}>
          <Ionicons name="shield-checkmark" size={14} color={colors.primaryDark} />
          <Text style={styles.safetyText}>
            Keep deals inside the app. Payments outside escrow are not protected.
          </Text>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((m) => {
            const mine = m.sender_id === profile.id;
            return (
              <View key={m.id} style={[styles.bubbleRow, mine && styles.bubbleRowMine]}>
                <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                  <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>
                    {m.body}
                  </Text>
                  {m.flagged && (
                    <View style={styles.flaggedRow}>
                      <Ionicons
                        name="eye-off"
                        size={11}
                        color={mine ? colors.primaryLight : colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.flaggedText,
                          { color: mine ? colors.primaryLight : colors.textMuted },
                        ]}
                      >
                        Contact info hidden
                      </Text>
                    </View>
                  )}
                  <Text
                    style={[
                      styles.time,
                      { color: mine ? colors.primaryLight : colors.textMuted },
                    ]}
                  >
                    {new Date(m.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {warning && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>{warning}</Text>
          </View>
        )}

        {/* Composer */}
        <View style={styles.composer}>
          <TextInput
            placeholder="Type a message..."
            placeholderTextColor={colors.textMuted}
            value={draft}
            onChangeText={setDraft}
            style={styles.input}
            multiline
          />
          <Pressable
            onPress={() => draft.trim().length > 0 && send.mutate()}
            style={[styles.sendBtn, draft.trim().length === 0 && { opacity: 0.4 }]}
          >
            <Ionicons name="send" size={18} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  safetyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
  },
  safetyText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  messages: {
    padding: spacing.lg,
    gap: spacing.sm,
    flexGrow: 1,
  },
  bubbleRow: {
    flexDirection: 'row',
  },
  bubbleRowMine: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: radius.sm,
  },
  bubbleTheirs: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: radius.sm,
  },
  bubbleText: {
    fontSize: font.body,
    color: colors.text,
    lineHeight: 21,
  },
  bubbleTextMine: {
    color: colors.white,
  },
  flaggedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  flaggedText: {
    fontSize: 10,
    fontWeight: '600',
  },
  time: {
    fontSize: 10,
    alignSelf: 'flex-end',
  },
  warningBox: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xs,
    backgroundColor: '#FEF3C7',
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  warningText: {
    fontSize: font.small,
    color: '#92400E',
    fontWeight: '600',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: font.body,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
