export type Role = 'client' | 'influencer';

export interface Profile {
  id: string;
  role: Role;
  full_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
}

// ---------- M2: profiles, services, verification ----------

export type Platform = 'tiktok' | 'instagram' | 'youtube';

export interface PlatformStat {
  platform: Platform;
  handle: string;
  followers: number;
}

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface InfluencerDetails {
  user_id: string;
  bio: string;
  niches: string[];
  platforms: PlatformStat[];
  verification_status: VerificationStatus;
  /** Unique code the influencer must place in their social bio. */
  verification_code: string;
  /** Local/remote URIs of submitted CNIC images. */
  cnic_front_url: string | null;
  cnic_back_url: string | null;
}

export interface ClientDetails {
  user_id: string;
  business_name: string;
  description: string;
  website: string;
}

export type ServiceType =
  | 'tiktok_video'
  | 'tiktok_mention'
  | 'ig_reel'
  | 'ig_story'
  | 'ig_post'
  | 'yt_video'
  | 'ugc_video'
  | 'custom';

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  tiktok_video: 'TikTok video (dedicated)',
  tiktok_mention: 'TikTok mention',
  ig_reel: 'Instagram Reel',
  ig_story: 'Instagram Story',
  ig_post: 'Instagram Post',
  yt_video: 'YouTube video',
  ugc_video: 'UGC video',
  custom: 'Custom',
};

export interface Service {
  id: string;
  influencer_id: string;
  title: string;
  type: ServiceType;
  description: string;
  /** Price in PKR set by the influencer. */
  price: number;
  delivery_days: number;
  active: boolean;
}

/** Platform fee constants (see PLANNING.md §6). */
export const INFLUENCER_COMMISSION = 0.10;
export const CLIENT_FEE = 0.05;

// ---------- M3: marketplace ----------

/** Aggregated, display-ready influencer entry for the marketplace. */
export interface InfluencerListing {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  niches: string[];
  platforms: PlatformStat[];
  verified: boolean;
  rating: number | null;
  reviews_count: number;
  services: Service[];
}

export type MarketSort = 'rating' | 'followers' | 'price_asc' | 'price_desc';

export interface MarketFilters {
  search?: string;
  platform?: Platform;
  niche?: string;
  minFollowers?: number;
  sort?: MarketSort;
}

export function totalFollowers(listing: InfluencerListing): number {
  return listing.platforms.reduce((sum, p) => sum + p.followers, 0);
}

export function minPrice(listing: InfluencerListing): number | null {
  const active = listing.services.filter((s) => s.active);
  if (active.length === 0) return null;
  return Math.min(...active.map((s) => s.price));
}

export function formatFollowers(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

// ---------- M4: orders, escrow, wallet ----------

export type OrderStatus =
  | 'awaiting_payment'    // real mode: client must transfer + upload receipt → admin confirms
  | 'awaiting_acceptance' // paid into escrow, influencer must accept/decline
  | 'active'              // influencer working
  | 'delivered'           // proof submitted, client reviewing (3-day auto-approve)
  | 'revision'            // client asked for changes
  | 'completed'           // approved → influencer earning released to wallet
  | 'declined'            // influencer declined → refund
  | 'disputed'            // escalated to admin
  | 'cancelled';          // cancelled before acceptance → refund

export interface Order {
  id: string;
  client_id: string;
  client_name: string;
  influencer_id: string;
  influencer_name: string;
  service_id: string;
  service_title: string;
  service_type: ServiceType;
  /** Service price set by influencer (PKR). */
  price: number;
  /** 5% client protection fee (PKR). */
  client_fee: number;
  /** 10% platform commission (PKR). */
  commission: number;
  /** price − commission → released to influencer on completion. */
  influencer_earning: number;
  status: OrderStatus;
  /** Bank/wallet transfer receipt uploaded by the client (manual payment MVP). */
  receipt_url: string | null;
  /** Client's brief/requirements for the promotion. */
  requirements: string;
  delivery_link: string | null;
  delivery_note: string | null;
  delivery_days: number;
  created_at: string;
  accepted_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; bg: string }
> = {
  awaiting_payment: { label: 'Awaiting payment', color: '#92400E', bg: '#FEF3C7' },
  awaiting_acceptance: { label: 'Awaiting acceptance', color: '#92400E', bg: '#FEF3C7' },
  active: { label: 'In progress', color: '#1E40AF', bg: '#DBEAFE' },
  delivered: { label: 'Delivered — in review', color: '#5B21B6', bg: '#EDE9FE' },
  revision: { label: 'Revision requested', color: '#92400E', bg: '#FEF3C7' },
  completed: { label: 'Completed', color: '#166534', bg: '#DCFCE7' },
  declined: { label: 'Declined — refunded', color: '#991B1B', bg: '#FEE2E2' },
  disputed: { label: 'Disputed', color: '#991B1B', bg: '#FEE2E2' },
  cancelled: { label: 'Cancelled — refunded', color: '#475569', bg: '#F1F5F9' },
};

/** Days after delivery before the order auto-approves. */
export const AUTO_APPROVE_DAYS = 3;

export function orderFees(price: number): {
  clientFee: number;
  commission: number;
  influencerEarning: number;
  clientTotal: number;
} {
  const clientFee = Math.round(price * CLIENT_FEE);
  const commission = Math.round(price * INFLUENCER_COMMISSION);
  return {
    clientFee,
    commission,
    influencerEarning: price - commission,
    clientTotal: price + clientFee,
  };
}

export type WithdrawalMethod = 'jazzcash' | 'easypaisa' | 'bank';

// ---------- Payment methods (admin-managed, shown to clients) ----------

export type PaymentMethodType = 'easypaisa' | 'jazzcash' | 'bank';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank transfer',
};

export interface PaymentMethod {
  id: string;
  method_type: PaymentMethodType;
  account_title: string;
  account_number: string;
  bank_name: string | null;
  iban: string | null;
  /** Only active methods are shown to clients at checkout. */
  active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Withdrawal {
  id: string;
  user_id: string;
  amount: number;
  method: WithdrawalMethod;
  account_details: string;
  status: 'pending' | 'paid' | 'rejected';
  created_at: string;
}

// ---------- M7: reviews ----------

export interface Review {
  id: string;
  order_id: string;
  from_id: string;
  from_name: string;
  /** The user being reviewed. */
  to_id: string;
  stars: number; // 1..5
  text: string;
  created_at: string;
}

// ---------- M5: chat ----------

export interface Conversation {
  id: string;
  client_id: string;
  client_name: string;
  influencer_id: string;
  influencer_name: string;
  last_message: string;
  last_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  /** True when contact info was detected and masked. */
  flagged: boolean;
  created_at: string;
}

export const NICHES = [
  'Fashion',
  'Beauty',
  'Food',
  'Tech',
  'Gaming',
  'Fitness',
  'Education',
  'Comedy',
  'Travel',
  'Lifestyle',
  'Business',
  'Music',
] as const;
