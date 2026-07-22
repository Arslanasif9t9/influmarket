// Sample marketplace data for DEMO mode (no backend connected).
// Lets the client side be fully explored before real influencers sign up.
import type { InfluencerListing, Service, ServiceType } from '@/types';

function svc(
  influencerId: string,
  n: number,
  type: ServiceType,
  title: string,
  price: number,
  deliveryDays: number,
): Service {
  return {
    id: `demo-svc-${influencerId}-${n}`,
    influencer_id: influencerId,
    title,
    type,
    description: 'Includes concept, shooting, editing and posting. Post stays live for at least 30 days. 1 revision included.',
    price,
    delivery_days: deliveryDays,
    active: true,
  };
}

export const DEMO_INFLUENCERS: InfluencerListing[] = [
  {
    id: 'demo-inf-1',
    full_name: 'Ayesha Malik',
    avatar_url: null,
    bio: 'Food & lifestyle creator from Lahore. I make restaurant reviews and street-food discoveries that make people hungry 🍜',
    niches: ['Food', 'Lifestyle'],
    platforms: [
      { platform: 'tiktok', handle: '@ayeshaeats', followers: 480_000 },
      { platform: 'instagram', handle: '@ayesha.eats', followers: 150_000 },
    ],
    verified: true,
    rating: 4.9,
    reviews_count: 37,
    services: [
      svc('demo-inf-1', 1, 'tiktok_video', '1 dedicated TikTok review video', 25_000, 4),
      svc('demo-inf-1', 2, 'ig_reel', 'Instagram Reel feature', 18_000, 3),
      svc('demo-inf-1', 3, 'ig_story', 'Story shoutout (24h)', 6_000, 1),
    ],
  },
  {
    id: 'demo-inf-2',
    full_name: 'Hamza Sheikh',
    avatar_url: null,
    bio: 'Tech reviewer — phones, gadgets, apps. Honest reviews in Urdu that my audience actually trusts.',
    niches: ['Tech'],
    platforms: [
      { platform: 'youtube', handle: 'HamzaTechPK', followers: 620_000 },
      { platform: 'tiktok', handle: '@hamzatech', followers: 210_000 },
    ],
    verified: true,
    rating: 4.8,
    reviews_count: 52,
    services: [
      svc('demo-inf-2', 1, 'yt_video', 'Dedicated YouTube review', 60_000, 7),
      svc('demo-inf-2', 2, 'tiktok_video', 'TikTok app/gadget feature', 22_000, 4),
    ],
  },
  {
    id: 'demo-inf-3',
    full_name: 'Zara Qureshi',
    avatar_url: null,
    bio: 'Fashion & beauty content. Brand shoots, styling videos and honest product try-ons for desi skin tones ✨',
    niches: ['Fashion', 'Beauty'],
    platforms: [
      { platform: 'instagram', handle: '@zaraqstyle', followers: 340_000 },
      { platform: 'tiktok', handle: '@zaraq', followers: 120_000 },
    ],
    verified: true,
    rating: 4.7,
    reviews_count: 29,
    services: [
      svc('demo-inf-3', 1, 'ig_reel', 'Styled Reel with product', 20_000, 5),
      svc('demo-inf-3', 2, 'ig_post', 'Feed post + caption', 12_000, 3),
      svc('demo-inf-3', 3, 'ugc_video', 'UGC video (for your ads)', 15_000, 4),
    ],
  },
  {
    id: 'demo-inf-4',
    full_name: 'Bilal Ahmed',
    avatar_url: null,
    bio: 'Gaming + comedy skits. PUBG Mobile content and funny voiceovers. Young male audience 16-28.',
    niches: ['Gaming', 'Comedy'],
    platforms: [{ platform: 'tiktok', handle: '@bilalgamez', followers: 890_000 }],
    verified: true,
    rating: 4.6,
    reviews_count: 44,
    services: [
      svc('demo-inf-4', 1, 'tiktok_video', 'Dedicated TikTok (gaming/app promo)', 35_000, 3),
      svc('demo-inf-4', 2, 'tiktok_mention', 'In-video mention', 12_000, 2),
    ],
  },
  {
    id: 'demo-inf-5',
    full_name: 'Fatima Noor',
    avatar_url: null,
    bio: 'Fitness coach & wellness creator. Home workouts, nutrition tips and healthy desi recipes.',
    niches: ['Fitness', 'Food'],
    platforms: [
      { platform: 'instagram', handle: '@fitwithfatima', followers: 95_000 },
      { platform: 'youtube', handle: 'FitWithFatima', followers: 60_000 },
    ],
    verified: true,
    rating: 5.0,
    reviews_count: 18,
    services: [
      svc('demo-inf-5', 1, 'ig_reel', 'Workout Reel with product', 10_000, 4),
      svc('demo-inf-5', 2, 'yt_video', 'YouTube integration (2-3 min)', 25_000, 7),
    ],
  },
  {
    id: 'demo-inf-6',
    full_name: 'Usman Tariq',
    avatar_url: null,
    bio: 'Travel vlogger covering northern Pakistan. Cinematic drone shots and hidden gems 🏔️',
    niches: ['Travel'],
    platforms: [
      { platform: 'youtube', handle: 'UsmanExplores', followers: 310_000 },
      { platform: 'instagram', handle: '@usman.explores', followers: 180_000 },
    ],
    verified: true,
    rating: 4.8,
    reviews_count: 23,
    services: [
      svc('demo-inf-6', 1, 'yt_video', 'Brand feature in travel vlog', 45_000, 10),
      svc('demo-inf-6', 2, 'ig_reel', 'Cinematic Reel at your location', 30_000, 7),
    ],
  },
  {
    id: 'demo-inf-7',
    full_name: 'Mahnoor Ali',
    avatar_url: null,
    bio: 'Student life, study tips and productivity content. Gen-Z audience, high engagement.',
    niches: ['Education', 'Lifestyle'],
    platforms: [{ platform: 'tiktok', handle: '@mahnoorstudies', followers: 55_000 }],
    verified: true,
    rating: 4.5,
    reviews_count: 9,
    services: [
      svc('demo-inf-7', 1, 'tiktok_video', 'Dedicated TikTok (app/service review)', 8_000, 3),
      svc('demo-inf-7', 2, 'tiktok_mention', 'Mention in study-vlog', 3_500, 2),
    ],
  },
  {
    id: 'demo-inf-8',
    full_name: 'Ali Raza',
    avatar_url: null,
    bio: 'Business & finance explained simply. Startup stories, side hustles and money tips in Urdu.',
    niches: ['Business', 'Education'],
    platforms: [
      { platform: 'instagram', handle: '@aliraza.biz', followers: 130_000 },
      { platform: 'tiktok', handle: '@alirazabiz', followers: 75_000 },
    ],
    verified: true,
    rating: 4.7,
    reviews_count: 15,
    services: [
      svc('demo-inf-8', 1, 'ig_reel', 'Business feature Reel', 14_000, 4),
      svc('demo-inf-8', 2, 'ugc_video', 'Testimonial-style UGC video', 10_000, 3),
    ],
  },
];
