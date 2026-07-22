// Data access layer.
// - Supabase configured → real backend.
// - Otherwise → AsyncStorage-backed DEMO store so the full app works offline.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { filterContactInfo } from '@/lib/chat-filter';
import { DEMO_INFLUENCERS } from '@/lib/demo-data';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  AUTO_APPROVE_DAYS,
  minPrice,
  totalFollowers,
  type ClientDetails,
  type Conversation,
  type InfluencerDetails,
  type InfluencerListing,
  type MarketFilters,
  type Message,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Review,
  type Service,
  type Withdrawal,
} from '@/types';

const key = (name: string, userId: string) => `influmarket.${name}.${userId}`;

async function readLocal<T>(k: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(k);
  return raw ? (JSON.parse(raw) as T) : null;
}

async function writeLocal(k: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(k, JSON.stringify(value));
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeVerificationCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `INF-${code}`;
}

// ---------- Influencer details ----------

function defaultInfluencerDetails(userId: string): InfluencerDetails {
  return {
    user_id: userId,
    bio: '',
    niches: [],
    platforms: [],
    verification_status: 'unverified',
    verification_code: makeVerificationCode(),
    cnic_front_url: null,
    cnic_back_url: null,
  };
}

export async function getInfluencerDetails(userId: string): Promise<InfluencerDetails> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_influencer_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (data) return data as InfluencerDetails;
    const fresh = defaultInfluencerDetails(userId);
    await supabase.from('im_influencer_profiles').insert(fresh);
    return fresh;
  }
  const local = await readLocal<InfluencerDetails>(key('inf', userId));
  if (local) return local;
  const fresh = defaultInfluencerDetails(userId);
  await writeLocal(key('inf', userId), fresh);
  return fresh;
}

export async function saveInfluencerDetails(details: InfluencerDetails): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_influencer_profiles').upsert(details);
    return;
  }
  await writeLocal(key('inf', details.user_id), details);
}

// ---------- Client details ----------

function defaultClientDetails(userId: string): ClientDetails {
  return { user_id: userId, business_name: '', description: '', website: '' };
}

export async function getClientDetails(userId: string): Promise<ClientDetails> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_client_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    return (data as ClientDetails | null) ?? defaultClientDetails(userId);
  }
  return (await readLocal<ClientDetails>(key('client', userId))) ?? defaultClientDetails(userId);
}

export async function saveClientDetails(details: ClientDetails): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_client_profiles').upsert(details);
    return;
  }
  await writeLocal(key('client', details.user_id), details);
}

// ---------- Services ----------

export async function listServices(influencerId: string): Promise<Service[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_services')
      .select('*')
      .eq('influencer_id', influencerId)
      .order('price', { ascending: true });
    return (data as Service[] | null) ?? [];
  }
  return (await readLocal<Service[]>(key('services', influencerId))) ?? [];
}

export async function saveService(service: Service): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_services').upsert(service);
    return;
  }
  const all = await listServices(service.influencer_id);
  const idx = all.findIndex((s) => s.id === service.id);
  if (idx >= 0) all[idx] = service;
  else all.push(service);
  await writeLocal(key('services', service.influencer_id), all);
}

// ---------- Marketplace (M3) ----------

async function fetchAllListings(): Promise<InfluencerListing[]> {
  if (!isSupabaseConfigured) return DEMO_INFLUENCERS;

  // Only verified influencers appear in the marketplace.
  const [{ data: profiles }, { data: services }] = await Promise.all([
    supabase
      .from('im_influencer_profiles')
      .select('*, profile:im_users!user_id(full_name, avatar_url)')
      .eq('verification_status', 'verified'),
    supabase.from('im_services').select('*').eq('active', true),
  ]);

  return (profiles ?? []).map((row: Record<string, unknown>) => {
    const p = row.profile as { full_name: string; avatar_url: string | null } | null;
    return {
      id: row.user_id as string,
      full_name: p?.full_name ?? 'Influencer',
      avatar_url: p?.avatar_url ?? null,
      bio: (row.bio as string) ?? '',
      niches: (row.niches as string[]) ?? [],
      platforms: (row.platforms as InfluencerListing['platforms']) ?? [],
      verified: true,
      rating: null, // Reviews arrive in M7.
      reviews_count: 0,
      services: ((services ?? []) as Service[]).filter((s) => s.influencer_id === row.user_id),
    };
  });
}

export async function listInfluencers(filters: MarketFilters = {}): Promise<InfluencerListing[]> {
  let items = await fetchAllListings();

  if (filters.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (i) =>
        i.full_name.toLowerCase().includes(q) ||
        i.bio.toLowerCase().includes(q) ||
        i.platforms.some((p) => p.handle.toLowerCase().includes(q)),
    );
  }
  if (filters.platform) {
    items = items.filter((i) => i.platforms.some((p) => p.platform === filters.platform));
  }
  if (filters.niche) {
    items = items.filter((i) => i.niches.includes(filters.niche!));
  }
  if (filters.minFollowers) {
    items = items.filter((i) => totalFollowers(i) >= filters.minFollowers!);
  }

  const sort = filters.sort ?? 'rating';
  items = [...items].sort((a, b) => {
    switch (sort) {
      case 'followers':
        return totalFollowers(b) - totalFollowers(a);
      case 'price_asc':
        return (minPrice(a) ?? Infinity) - (minPrice(b) ?? Infinity);
      case 'price_desc':
        return (minPrice(b) ?? 0) - (minPrice(a) ?? 0);
      case 'rating':
      default:
        return (b.rating ?? 0) - (a.rating ?? 0);
    }
  });

  return items;
}

export async function getInfluencerListing(id: string): Promise<InfluencerListing | null> {
  const all = await fetchAllListings();
  return all.find((i) => i.id === id) ?? null;
}

export async function deleteService(serviceId: string, influencerId: string): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_services').delete().eq('id', serviceId);
    return;
  }
  const all = await listServices(influencerId);
  await writeLocal(
    key('services', influencerId),
    all.filter((s) => s.id !== serviceId),
  );
}

// ---------- Orders & escrow (M4) ----------

const ORDERS_KEY = 'influmarket.orders';

async function readAllOrdersLocal(): Promise<Order[]> {
  return (await readLocal<Order[]>(ORDERS_KEY)) ?? [];
}

async function writeAllOrdersLocal(orders: Order[]): Promise<void> {
  await writeLocal(ORDERS_KEY, orders);
}

/** Delivered orders auto-complete after AUTO_APPROVE_DAYS (protects the influencer). */
function applyAutoApprove(order: Order): Order {
  if (order.status === 'delivered' && order.delivered_at) {
    const deadline = new Date(order.delivered_at).getTime() + AUTO_APPROVE_DAYS * 86_400_000;
    if (Date.now() > deadline) {
      return { ...order, status: 'completed', completed_at: new Date().toISOString() };
    }
  }
  return order;
}

async function persistAutoApprovals(orders: Order[], processed: Order[]): Promise<void> {
  const changed = processed.some((o, i) => o.status !== orders[i]?.status);
  if (!changed) return;
  if (isSupabaseConfigured) {
    await Promise.all(
      processed
        .filter((o, i) => o.status !== orders[i]?.status)
        .map((o) =>
          supabase
            .from('im_orders')
            .update({ status: o.status, completed_at: o.completed_at })
            .eq('id', o.id),
        ),
    );
  } else {
    const all = await readAllOrdersLocal();
    const byId = new Map(processed.map((o) => [o.id, o]));
    await writeAllOrdersLocal(all.map((o) => byId.get(o.id) ?? o));
  }
}

export async function createOrder(order: Order): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_orders').insert(order);
    return;
  }
  const all = await readAllOrdersLocal();
  all.unshift(order);
  await writeAllOrdersLocal(all);
}

export async function listOrders(userId: string): Promise<Order[]> {
  let orders: Order[];
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_orders')
      .select('*')
      .or(`client_id.eq.${userId},influencer_id.eq.${userId}`)
      .order('created_at', { ascending: false });
    orders = (data as Order[] | null) ?? [];
  } else {
    orders = (await readAllOrdersLocal()).filter(
      (o) => o.client_id === userId || o.influencer_id === userId,
    );
  }
  const processed = orders.map(applyAutoApprove);
  await persistAutoApprovals(orders, processed);
  return processed;
}

export async function getOrder(orderId: string): Promise<Order | null> {
  let order: Order | null;
  if (isSupabaseConfigured) {
    const { data } = await supabase.from('im_orders').select('*').eq('id', orderId).maybeSingle();
    order = (data as Order | null) ?? null;
  } else {
    order = (await readAllOrdersLocal()).find((o) => o.id === orderId) ?? null;
  }
  if (!order) return null;
  const processed = applyAutoApprove(order);
  if (processed.status !== order.status) await persistAutoApprovals([order], [processed]);
  return processed;
}

export async function updateOrder(orderId: string, patch: Partial<Order>): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_orders').update(patch).eq('id', orderId);
    return;
  }
  const all = await readAllOrdersLocal();
  await writeAllOrdersLocal(all.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));
}

/** Convenience: status transition with the right timestamps. */
export async function transitionOrder(orderId: string, status: OrderStatus): Promise<void> {
  const now = new Date().toISOString();
  const patch: Partial<Order> = { status };
  if (status === 'active') patch.accepted_at = now;
  if (status === 'delivered') patch.delivered_at = now;
  if (status === 'completed') patch.completed_at = now;
  await updateOrder(orderId, patch);
}

// ---------- Wallet & withdrawals (M4) ----------

const WITHDRAWALS_KEY = 'influmarket.withdrawals';

export async function listWithdrawals(userId: string): Promise<Withdrawal[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_withdrawals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return (data as Withdrawal[] | null) ?? [];
  }
  const all = (await readLocal<Withdrawal[]>(WITHDRAWALS_KEY)) ?? [];
  return all.filter((w) => w.user_id === userId);
}

export async function createWithdrawal(withdrawal: Withdrawal): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_withdrawals').insert(withdrawal);
    return;
  }
  const all = (await readLocal<Withdrawal[]>(WITHDRAWALS_KEY)) ?? [];
  all.unshift(withdrawal);
  await writeLocal(WITHDRAWALS_KEY, all);
}

export interface WalletSummary {
  /** Released earnings minus withdrawals (pending + paid). */
  available: number;
  /** Earnings from accepted-but-not-yet-completed orders. */
  pending: number;
  totalEarned: number;
  totalWithdrawn: number;
}

export async function getWallet(userId: string): Promise<WalletSummary> {
  const [orders, withdrawals] = await Promise.all([listOrders(userId), listWithdrawals(userId)]);
  const mine = orders.filter((o) => o.influencer_id === userId);
  const totalEarned = mine
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + o.influencer_earning, 0);
  const pending = mine
    .filter((o) => ['active', 'delivered', 'revision'].includes(o.status))
    .reduce((sum, o) => sum + o.influencer_earning, 0);
  const totalWithdrawn = withdrawals
    .filter((w) => w.status !== 'rejected')
    .reduce((sum, w) => sum + w.amount, 0);
  return { available: totalEarned - totalWithdrawn, pending, totalEarned, totalWithdrawn };
}

// ---------- Chat (M5) ----------

const CONVERSATIONS_KEY = 'influmarket.conversations';
const MESSAGES_KEY = 'influmarket.messages';

async function readConversationsLocal(): Promise<Conversation[]> {
  return (await readLocal<Conversation[]>(CONVERSATIONS_KEY)) ?? [];
}

async function readMessagesLocal(): Promise<Message[]> {
  return (await readLocal<Message[]>(MESSAGES_KEY)) ?? [];
}

export async function listConversations(userId: string): Promise<Conversation[]> {
  let convs: Conversation[];
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_conversations')
      .select('*')
      .or(`client_id.eq.${userId},influencer_id.eq.${userId}`)
      .order('last_at', { ascending: false });
    convs = (data as Conversation[] | null) ?? [];
  } else {
    convs = (await readConversationsLocal()).filter(
      (c) => c.client_id === userId || c.influencer_id === userId,
    );
  }
  return convs.sort((a, b) => b.last_at.localeCompare(a.last_at));
}

export async function getConversation(convId: string): Promise<Conversation | null> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_conversations')
      .select('*')
      .eq('id', convId)
      .maybeSingle();
    return (data as Conversation | null) ?? null;
  }
  return (await readConversationsLocal()).find((c) => c.id === convId) ?? null;
}

export async function getOrCreateConversation(args: {
  clientId: string;
  clientName: string;
  influencerId: string;
  influencerName: string;
}): Promise<string> {
  const existing = (await listConversations(args.clientId)).find(
    (c) => c.influencer_id === args.influencerId,
  );
  if (existing) return existing.id;

  const conv: Conversation = {
    id: newId('conv'),
    client_id: args.clientId,
    client_name: args.clientName,
    influencer_id: args.influencerId,
    influencer_name: args.influencerName,
    last_message: '',
    last_at: new Date().toISOString(),
  };
  if (isSupabaseConfigured) {
    await supabase.from('im_conversations').insert(conv);
  } else {
    const all = await readConversationsLocal();
    all.unshift(conv);
    await writeLocal(CONVERSATIONS_KEY, all);
  }
  return conv.id;
}

export async function listMessages(convId: string): Promise<Message[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_messages')
      .select('*')
      .eq('conversation_id', convId)
      .order('created_at', { ascending: true });
    return (data as Message[] | null) ?? [];
  }
  return (await readMessagesLocal())
    .filter((m) => m.conversation_id === convId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

async function appendMessage(message: Message): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_messages').insert(message);
    await supabase
      .from('im_conversations')
      .update({ last_message: message.body, last_at: message.created_at })
      .eq('id', message.conversation_id);
    return;
  }
  const msgs = await readMessagesLocal();
  msgs.push(message);
  await writeLocal(MESSAGES_KEY, msgs);
  const convs = await readConversationsLocal();
  await writeLocal(
    CONVERSATIONS_KEY,
    convs.map((c) =>
      c.id === message.conversation_id
        ? { ...c, last_message: message.body, last_at: message.created_at }
        : c,
    ),
  );
}

const DEMO_REPLIES = [
  'Thanks for your message! Which product or service do you want me to promote?',
  'Sounds interesting! Please place the order from my services so the payment is secured in escrow, then I will start right away.',
  "Sure, that works for me. Anything specific you'd like me to highlight in the video?",
  'Got it 👍 Once the order is placed I can deliver within the listed time.',
];

/**
 * Sends a message with the anti-bypass filter applied.
 * Returns the violations that were masked (empty = clean send).
 */
export async function sendMessage(args: {
  conversationId: string;
  senderId: string;
  body: string;
}): Promise<string[]> {
  const { clean, violations } = filterContactInfo(args.body);
  const message: Message = {
    id: newId('msg'),
    conversation_id: args.conversationId,
    sender_id: args.senderId,
    body: clean,
    flagged: violations.length > 0,
    created_at: new Date().toISOString(),
  };
  await appendMessage(message);

  // DEMO: the other party auto-replies so chat feels alive without a backend.
  if (!isSupabaseConfigured) {
    const conv = await getConversation(args.conversationId);
    if (conv) {
      const otherId = args.senderId === conv.client_id ? conv.influencer_id : conv.client_id;
      const msgCount = (await listMessages(args.conversationId)).filter(
        (m) => m.sender_id === otherId,
      ).length;
      const reply: Message = {
        id: newId('msg'),
        conversation_id: args.conversationId,
        sender_id: otherId,
        body:
          violations.length > 0
            ? 'Please keep our conversation inside the app — contact details are hidden anyway, and orders outside escrow have no protection.'
            : DEMO_REPLIES[msgCount % DEMO_REPLIES.length],
        flagged: false,
        created_at: new Date(Date.now() + 1500).toISOString(),
      };
      setTimeout(() => {
        appendMessage(reply);
      }, 1500);
    }
  }

  return violations;
}

// ---------- Payment methods (admin-managed) ----------

const PAYMENT_METHODS_KEY = 'influmarket.payment-methods';

function defaultPaymentMethods(): PaymentMethod[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'pm-easypaisa-arslan',
      method_type: 'easypaisa',
      account_title: 'Arslan Ahmad',
      account_number: '03450776252',
      bank_name: null,
      iban: null,
      active: true,
      sort_order: 0,
      created_at: now,
      updated_at: now,
    },
  ];
}

async function readPaymentMethodsLocal(): Promise<PaymentMethod[]> {
  const stored = await readLocal<PaymentMethod[]>(PAYMENT_METHODS_KEY);
  if (stored) return stored;
  const defaults = defaultPaymentMethods();
  await writeLocal(PAYMENT_METHODS_KEY, defaults);
  return defaults;
}

/** Active methods only — what clients see at checkout. */
export async function listActivePaymentMethods(): Promise<PaymentMethod[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_payment_methods')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });
    return (data as PaymentMethod[] | null) ?? [];
  }
  return (await readPaymentMethodsLocal())
    .filter((m) => m.active)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export async function adminListPaymentMethods(): Promise<PaymentMethod[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_payment_methods')
      .select('*')
      .order('sort_order', { ascending: true });
    return (data as PaymentMethod[] | null) ?? [];
  }
  return (await readPaymentMethodsLocal()).sort((a, b) => a.sort_order - b.sort_order);
}

/** Add + edit (upsert). Sets updated_at automatically. */
export async function adminSavePaymentMethod(method: PaymentMethod): Promise<void> {
  const next = { ...method, updated_at: new Date().toISOString() };
  if (isSupabaseConfigured) {
    await supabase.from('im_payment_methods').upsert(next);
    return;
  }
  const all = await readPaymentMethodsLocal();
  const idx = all.findIndex((m) => m.id === next.id);
  if (idx >= 0) all[idx] = next;
  else all.push(next);
  await writeLocal(PAYMENT_METHODS_KEY, all);
}

export async function adminSetPaymentMethodActive(id: string, active: boolean): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase
      .from('im_payment_methods')
      .update({ active, updated_at: new Date().toISOString() })
      .eq('id', id);
    return;
  }
  const all = await readPaymentMethodsLocal();
  await writeLocal(
    PAYMENT_METHODS_KEY,
    all.map((m) => (m.id === id ? { ...m, active } : m)),
  );
}

export async function adminDeletePaymentMethod(id: string): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_payment_methods').delete().eq('id', id);
    return;
  }
  const all = await readPaymentMethodsLocal();
  await writeLocal(
    PAYMENT_METHODS_KEY,
    all.filter((m) => m.id !== id),
  );
}

// ---------- Reviews (M7) ----------

const REVIEWS_KEY = 'influmarket.reviews';

export async function listReviewsFor(userId: string): Promise<Review[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_reviews')
      .select('*')
      .eq('to_id', userId)
      .order('created_at', { ascending: false });
    return (data as Review[] | null) ?? [];
  }
  const all = (await readLocal<Review[]>(REVIEWS_KEY)) ?? [];
  return all
    .filter((r) => r.to_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getMyReview(orderId: string, fromId: string): Promise<Review | null> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_reviews')
      .select('*')
      .eq('order_id', orderId)
      .eq('from_id', fromId)
      .maybeSingle();
    return (data as Review | null) ?? null;
  }
  const all = (await readLocal<Review[]>(REVIEWS_KEY)) ?? [];
  return all.find((r) => r.order_id === orderId && r.from_id === fromId) ?? null;
}

export async function createReview(review: Review): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_reviews').insert(review);
    return;
  }
  const all = (await readLocal<Review[]>(REVIEWS_KEY)) ?? [];
  all.unshift(review);
  await writeLocal(REVIEWS_KEY, all);
}

export function reviewsSummary(reviews: Review[]): { count: number; avg: number | null } {
  if (reviews.length === 0) return { count: 0, avg: null };
  const avg = reviews.reduce((s, r) => s + r.stars, 0) / reviews.length;
  return { count: reviews.length, avg: Math.round(avg * 10) / 10 };
}

// ---------- Admin (M6) ----------
// NOTE: In production the admin build must run with elevated access
// (Supabase service-role key on a secured deployment, or admin JWT claims
// + dedicated RLS policies). The anon-key paths below work for the demo
// and for an initial trusted-operator setup.

export interface AdminVerificationEntry {
  details: InfluencerDetails;
  display_name: string;
}

export async function adminListVerifications(): Promise<AdminVerificationEntry[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_influencer_profiles')
      .select('*, profile:im_users!user_id(full_name)')
      .neq('verification_status', 'verified')
      .order('created_at', { ascending: false });
    return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
      details: row as unknown as InfluencerDetails,
      display_name:
        (row.profile as { full_name?: string } | null)?.full_name ?? 'Influencer',
    }));
  }
  const keys = await AsyncStorage.getAllKeys();
  const detailKeys = keys.filter((k) => k.startsWith('influmarket.inf.'));
  const entries: AdminVerificationEntry[] = [];
  for (const k of detailKeys) {
    const details = await readLocal<InfluencerDetails>(k);
    if (details) {
      entries.push({
        details,
        display_name: details.user_id === 'demo-influencer' ? 'Demo Influencer' : details.user_id,
      });
    }
  }
  return entries;
}

export async function adminSetVerification(
  userId: string,
  status: InfluencerDetails['verification_status'],
): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase
      .from('im_influencer_profiles')
      .update({ verification_status: status })
      .eq('user_id', userId);
    return;
  }
  const details = await readLocal<InfluencerDetails>(key('inf', userId));
  if (details) {
    await writeLocal(key('inf', userId), { ...details, verification_status: status });
  }
}

export async function adminListWithdrawals(): Promise<Withdrawal[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_withdrawals')
      .select('*')
      .order('created_at', { ascending: false });
    return (data as Withdrawal[] | null) ?? [];
  }
  return (await readLocal<Withdrawal[]>(WITHDRAWALS_KEY)) ?? [];
}

export async function adminSetWithdrawalStatus(
  withdrawalId: string,
  status: Withdrawal['status'],
): Promise<void> {
  if (isSupabaseConfigured) {
    await supabase.from('im_withdrawals').update({ status }).eq('id', withdrawalId);
    return;
  }
  const all = (await readLocal<Withdrawal[]>(WITHDRAWALS_KEY)) ?? [];
  await writeLocal(
    WITHDRAWALS_KEY,
    all.map((w) => (w.id === withdrawalId ? { ...w, status } : w)),
  );
}

/** Orders waiting for manual payment confirmation (receipt uploaded). */
export async function adminListPendingPayments(): Promise<Order[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_orders')
      .select('*')
      .eq('status', 'awaiting_payment')
      .order('created_at', { ascending: false });
    return (data as Order[] | null) ?? [];
  }
  return (await readAllOrdersLocal()).filter((o) => o.status === 'awaiting_payment');
}

/** confirm → escrow funded (awaiting_acceptance). reject → cancelled. */
export async function adminConfirmPayment(
  orderId: string,
  decision: 'confirm' | 'reject',
): Promise<void> {
  await transitionOrder(orderId, decision === 'confirm' ? 'awaiting_acceptance' : 'cancelled');
}

export async function adminListDisputes(): Promise<Order[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_orders')
      .select('*')
      .eq('status', 'disputed')
      .order('created_at', { ascending: false });
    return (data as Order[] | null) ?? [];
  }
  return (await readAllOrdersLocal()).filter((o) => o.status === 'disputed');
}

/** release → influencer gets paid (completed). refund → client gets money back (cancelled). */
export async function adminResolveDispute(
  orderId: string,
  resolution: 'release' | 'refund',
): Promise<void> {
  await transitionOrder(orderId, resolution === 'release' ? 'completed' : 'cancelled');
}

export interface AdminFlaggedMessage {
  message: Message;
  conversation: Conversation | null;
}

export async function adminListFlaggedMessages(): Promise<AdminFlaggedMessage[]> {
  if (isSupabaseConfigured) {
    const { data } = await supabase
      .from('im_messages')
      .select('*')
      .eq('flagged', true)
      .order('created_at', { ascending: false });
    const msgs = (data as Message[] | null) ?? [];
    const result: AdminFlaggedMessage[] = [];
    for (const m of msgs) {
      result.push({ message: m, conversation: await getConversation(m.conversation_id) });
    }
    return result;
  }
  const msgs = (await readMessagesLocal()).filter((m) => m.flagged);
  const convs = await readConversationsLocal();
  return msgs
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((m) => ({
      message: m,
      conversation: convs.find((c) => c.id === m.conversation_id) ?? null,
    }));
}

// ---------- Demo seeding (incoming orders for the demo influencer) ----------

export async function seedDemoChat(userId: string, userName: string): Promise<void> {
  if (isSupabaseConfigured) return;
  const seededKey = key('seeded-chat', userId);
  if (await readLocal<boolean>(seededKey)) return;

  const conv: Conversation = {
    id: newId('conv'),
    client_id: 'demo-client-khanfoods',
    client_name: 'Khan Foods',
    influencer_id: userId,
    influencer_name: userName,
    last_message: 'Salam! We loved your content. Can you also add an Instagram story along with the TikTok video?',
    last_at: new Date(Date.now() - 3_600_000).toISOString(),
  };
  const msg: Message = {
    id: newId('msg'),
    conversation_id: conv.id,
    sender_id: conv.client_id,
    body: conv.last_message,
    flagged: false,
    created_at: conv.last_at,
  };

  const convs = await readConversationsLocal();
  convs.unshift(conv);
  await writeLocal(CONVERSATIONS_KEY, convs);
  const msgs = await readMessagesLocal();
  msgs.push(msg);
  await writeLocal(MESSAGES_KEY, msgs);
  await writeLocal(seededKey, true);
}

export async function seedDemoInfluencerOrders(userId: string, userName: string): Promise<void> {
  if (isSupabaseConfigured) return;
  const seededKey = key('seeded-orders', userId);
  if (await readLocal<boolean>(seededKey)) return;

  const now = Date.now();
  const seeds: Order[] = [
    {
      id: newId('ord'),
      client_id: 'demo-client-khanfoods',
      client_name: 'Khan Foods',
      influencer_id: userId,
      influencer_name: userName,
      service_id: 'seed-svc-1',
      service_title: '1 dedicated TikTok video',
      service_type: 'tiktok_video',
      price: 12_000,
      client_fee: 600,
      commission: 1_200,
      influencer_earning: 10_800,
      status: 'awaiting_acceptance',
      receipt_url: null,
      requirements:
        'We are launching our new spicy burger. Please make a fun taste-test video and mention our weekend 20% discount. Tag @khanfoods.pk',
      delivery_link: null,
      delivery_note: null,
      delivery_days: 3,
      created_at: new Date(now - 2 * 3_600_000).toISOString(),
      accepted_at: null,
      delivered_at: null,
      completed_at: null,
    },
    {
      id: newId('ord'),
      client_id: 'demo-client-stylehub',
      client_name: 'StyleHub PK',
      influencer_id: userId,
      influencer_name: userName,
      service_id: 'seed-svc-2',
      service_title: 'Instagram Reel feature',
      service_type: 'ig_reel',
      price: 8_000,
      client_fee: 400,
      commission: 800,
      influencer_earning: 7_200,
      status: 'active',
      receipt_url: null,
      requirements:
        'Feature our summer lawn collection in a styling Reel. We will courier 3 outfits. Show our app checkout at the end.',
      delivery_link: null,
      delivery_note: null,
      delivery_days: 5,
      created_at: new Date(now - 26 * 3_600_000).toISOString(),
      accepted_at: new Date(now - 20 * 3_600_000).toISOString(),
      delivered_at: null,
      completed_at: null,
    },
  ];

  const all = await readAllOrdersLocal();
  await writeAllOrdersLocal([...seeds, ...all]);
  await writeLocal(seededKey, true);
}
