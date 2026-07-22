# Influencer Marketplace App — Complete Planning Document

> Status: PLANNING PHASE (no code yet)
> Last updated: 2026-07-22

---

## 1. Vision

A mobile marketplace that connects **Clients** (businesses, app owners, brands who want
marketing/promotion) with **verified Influencers** (TikTok, Instagram, YouTube).

Think: **"Fiverr, but only for influencer marketing"** — with strong verification and
payment protection so all money flows through the app.

---

## 2. User Roles

| Role | Who | What they do |
|------|-----|--------------|
| **Client** | Business, app owner, brand, shop | Posts campaigns, browses influencers, orders promotions, pays |
| **Influencer** | TikTok / Instagram / YouTube creators | Creates profile, gets verified, sets own rates, delivers promotion videos |
| **Admin (us)** | Platform team | Verifies influencers, resolves disputes, releases payments, bans rule-breakers |

One account = one role (chosen at signup). A user can create a second account for the other role if needed. (Simple for MVP.)

---

## 3. Core Concept: Why users CANNOT bypass the app

This is the most important design decision of the whole platform.

### The Golden Rule: **Escrow**

**Client's money goes to the APP first, not to the influencer.**

```
Client pays app  →  Money held in escrow  →  Influencer delivers video
→  Client approves (or 3-day auto-approve)  →  App releases money minus commission
```

### Why this kills the "deal outside" problem

Going outside the app is **risky for BOTH sides**:

| If they go outside... | Risk |
|---|---|
| Client pays influencer directly | Influencer can take money and disappear. No refund. No dispute. |
| Influencer works first, then asks payment | Client can refuse to pay after getting the video. |
| Either side gets scammed | No proof, no support, no recovery |

**Inside the app:**
- Client: "If influencer doesn't deliver, I get a **full refund**."
- Influencer: "Money is **already secured** before I start working. Guaranteed payment."

> We don't just BLOCK bypassing — we make staying on the platform MORE VALUABLE than leaving.
> Escrow = trust = the product itself. The commission is the price of trust.

### Layered Anti-Bypass Defense (5 layers)

1. **Escrow (core)** — described above. The main reason to stay.
2. **Contact info blocking in chat**
   - In-app chat only. No contact details visible anywhere before an order.
   - Auto-filter: phone numbers, emails, WhatsApp/Telegram/IG handles, links → blocked/masked (regex + pattern detection; AI moderation later).
   - Repeated attempts → warning → temporary chat ban → account review.
3. **Reputation lock-in**
   - Reviews, ratings, completed-orders count, badges, levels (New → Rising → Pro → Top) exist ONLY for on-platform orders.
   - An influencer's rank/visibility in search depends on completed platform orders. Working outside = invisible profile = fewer future clients.
4. **Terms of Service + enforcement**
   - Off-platform dealing = account ban (both sides). Report button: "This user asked me to pay outside" → reporter gets a small credit/bonus, violator gets banned.
5. **Feature gap**
   - Delivery proof system, dispute resolution, invoices, campaign tracking, milestone payments — none of this exists on WhatsApp. The app is simply a better way to work.

**Realistic note:** No marketplace stops 100% of leakage (even Fiverr/Upwork can't). Target: make bypassing pointless for the first deal (that's where escrow matters most) and expensive for repeat deals (reputation loss). First deals is where we capture commission; repeat clients often stay anyway for safety.

---

## 4. Influencer Verification System (trust = product)

### Level 1 — Social Account Ownership (required)
Influencer must PROVE the TikTok/Instagram account is theirs:
- **Code-in-bio method** (MVP, works without API approvals): app generates a unique code (e.g. `INF-8F3K2`), influencer puts it in their TikTok/IG bio temporarily, app/admin checks the public profile and confirms. Simple, free, reliable.
- Later: official OAuth login with TikTok/Instagram APIs (auto-fetch followers, engagement).

### Level 2 — Identity Verification (required for withdrawals)
- CNIC / national ID photo + selfie → admin manual review (MVP), automated KYC service later.
- Prevents fake accounts, enables safe payouts, legal protection.

### Level 3 — Stats Verification
- MVP: influencer submits screenshots of analytics (followers, avg views, engagement) → admin spot-checks against public profile.
- Later: pulled automatically via APIs.

### Verified Badge
Only fully verified influencers appear in search / can receive orders.
Badge shows: ✔ Identity verified · ✔ Account owner · follower count · engagement rate.

---

## 5. Rates & Services

Influencers set **their own prices** (as required). Structured as service packages:

| Service type | Example |
|---|---|
| 1 TikTok video (dedicated) | Rs 15,000 |
| 1 TikTok video (integrated mention) | Rs 8,000 |
| 1 Instagram Reel | Rs 12,000 |
| 1 Instagram Story (24h) | Rs 3,000 |
| Story + link/swipe-up | Rs 5,000 |
| App review video | Rs 20,000 |
| Custom offer | Client requests → influencer quotes |

- Each service = title, description, price, delivery time (days), what's included.
- Platform can show a "suggested price range" based on follower count (guidance only).

---

## 6. Commission Model (DECISION)

### How we charge: **Per order (transaction fee)** — NOT monthly ❌
Your instinct is correct. Monthly subscription = barrier to entry = empty marketplace. Per-order commission = we earn only when they earn = everyone joins free.

### Who pays: **BOTH sides, split unevenly** (recommended)

| Side | Fee | On Rs 10,000 order |
|---|---|---|
| **Influencer commission** | **10%** deducted from earnings | Influencer receives Rs 9,000 |
| **Client service fee** | **5%** added at checkout | Client pays Rs 10,500 |
| **Platform total** | **~15%** | **Rs 1,500 per order** |

**Why split instead of one side paying 15–20%?**
- 20% from influencers alone (Fiverr model) feels heavy → pushes them to bypass. 10% feels fair.
- 5% "service fee" on client side is small, framed as *payment protection fee* — clients accept it easily because escrow protects THEM.
- Both sides pay a little → neither side feels exploited → less bypass motivation.

### Fee display (transparency)
- Influencer sets Rs 10,000 → their dashboard clearly shows "You will receive Rs 9,000".
- Client sees Rs 10,000 + Rs 500 protection fee = Rs 10,500 at checkout.

### Future revenue (Phase 2+, not MVP)
- **Featured/promoted profiles** — influencers pay to appear at top of search.
- **Client subscription (optional)** — reduced fees + campaign tools for agencies/heavy users.
- **Withdrawal fee** — small flat fee on payouts (optional).

---

## 7. Order Lifecycle (the heart of the app)

```
1. Client finds influencer (search/filter: platform, niche, followers, price, rating)
2. Client sends ORDER (picks a service package) — or custom request → influencer quotes
3. Client PAYS → money enters ESCROW (app's account)
4. Influencer sees "New Order (payment secured)" → Accept / Decline (24h window)
5. Influencer creates & posts the promotion video
6. Influencer submits DELIVERY PROOF: link to the live post + screenshot/screen-recording
7. Client reviews:
   ✔ Approve → escrow released → influencer balance += amount − 10%
   ✖ Request revision (max 1–2 revisions, per service terms)
   ⚠ Dispute → admin reviews proof → decides refund or release
8. No client response in 3 days after delivery → AUTO-APPROVE (protects influencer)
9. Both sides leave REVIEWS (public, permanent)
10. Influencer withdraws balance → bank / JazzCash / Easypaisa payout
```

**Post-stay rule:** promotion post must stay live for an agreed period (e.g. 30 days). Admin can spot-check; deleted early → affects influencer rating.

**Cancellations:** before influencer accepts → instant full refund. After acceptance → mutual cancel or dispute.

---

## 8. Payments (Pakistan context)

Stripe is not available in Pakistan. Realistic options:

| Option | Notes |
|---|---|
| **Safepay** | PK payment gateway, cards + wallets, good API — strong candidate |
| **PayFast (PK)** | Cards + bank accounts, widely used |
| **JazzCash / Easypaisa business APIs** | Direct wallet integration |
| **Manual (MVP fallback)** | Client transfers to company account, uploads receipt, admin confirms → escrow credited. Slow but works day-1 with zero gateway approval. |

**Plan:** Start with a gateway (Safepay/PayFast) + manual fallback. Payouts to influencers: manual bank/JazzCash transfer at MVP (admin panel button), automated later.
**Prerequisite:** company bank account (and ideally company registration) for the escrow account. ⚠ To decide before launch.

---

## 9. Feature List

### MVP (Version 1 — launch with this)
**Auth & profiles**
- [ ] Signup/login (phone or email + OTP), role selection
- [ ] Influencer profile: bio, niche/categories, platforms, follower stats, portfolio (past work), service packages with prices
- [ ] Client profile: business name, logo, description
- [ ] Verification flow (code-in-bio + CNIC upload → admin approval)

**Marketplace**
- [ ] Search + filters (platform, niche, followers range, price range, rating)
- [ ] Influencer detail page (stats, services, reviews)
- [ ] Featured/top influencers on home

**Orders & payments**
- [ ] Order placement + escrow payment
- [ ] Order status tracking (Pending → Active → Delivered → Completed / Disputed)
- [ ] Delivery proof submission
- [ ] Approve / revision / dispute
- [ ] Auto-approve after 3 days
- [ ] Influencer wallet + withdrawal request
- [ ] Reviews & ratings (both directions)

**Chat**
- [ ] In-app chat (order-scoped + pre-order inquiry)
- [ ] Contact-info filter (regex blocking of phones/emails/handles/links)

**Admin panel (web, simple)**
- [ ] Verify influencers, view/ban users
- [ ] Confirm manual payments, process payouts
- [ ] Dispute resolution queue
- [ ] Flagged-chat review

**Notifications**
- [ ] Push notifications (new order, delivery, payment released, chat)

### Phase 2 (after launch)
- Campaigns: client posts a brief, influencers apply/bid
- TikTok/IG API integration (auto stats, OAuth verification)
- Automated payouts, automated KYC
- Levels/badges system, promoted listings
- AI chat moderation, multi-influencer campaign bundles, analytics dashboards
- iOS release (MVP can be Android-first)

---

## 10. Screens (mobile app)

**Shared:** Splash, Onboarding, Login/Signup, OTP, Role selection, Notifications, Chat list, Chat, Settings

**Client side:** Home (browse influencers), Search/Filters, Influencer profile, Service detail, Checkout/Payment, My orders, Order detail (proof review, approve/dispute), Reviews

**Influencer side:** Dashboard (earnings, active orders), My profile/services editor, Verification flow, Incoming orders, Order detail (submit proof), Wallet & withdrawals, Reviews

**Admin:** Web panel (not mobile) — verification queue, users, payments, disputes, reports

---

## 11. Tech Stack

### Mobile (already decided by owner ✔)
- React Native + Expo + TypeScript
- React Navigation, Zustand (state), TanStack Query (API)
- EAS Build → APK/AAB (Android first), IPA later
- Testing via Expo Go

### Backend (proposed — needed, app can't work without it)
- **Supabase** (recommended for speed):
  - Postgres DB, Auth (phone/email OTP), Storage (images/proofs), Realtime (chat), Edge Functions (order logic, fee calculation, escrow state machine)
  - Row Level Security for role-based access
- Admin panel: simple web app (Next.js) on the same Supabase — deployable on Vercel
- Push: Expo Notifications
- Alternative if more control needed later: Node.js (NestJS) + Postgres — can migrate, same DB engine

### Core data models (draft)
```
users (id, role, phone, email, name, status, created_at)
influencer_profiles (user_id, bio, niches[], platforms[], follower_stats, verification_status, rating, level)
verification_requests (user_id, type, evidence_url, status, reviewed_by)
services (id, influencer_id, title, type, description, price, delivery_days, active)
orders (id, client_id, influencer_id, service_id, amount, client_fee, influencer_commission,
        status: pending_payment|escrow|active|delivered|revision|completed|disputed|cancelled|refunded,
        delivery_proof_url, post_link, deadlines, timestamps)
transactions (id, order_id, type: escrow_in|release|refund|withdrawal, amount, method, status)
wallets (user_id, available_balance, pending_balance)
withdrawal_requests (id, user_id, amount, method, account_details, status)
chats / messages (id, order_id?, sender_id, body, flagged, blocked)
reviews (id, order_id, from_id, to_id, stars, text)
reports (id, reporter_id, reported_id, reason, evidence, status)
```

---

## 12. Build Roadmap (after planning approval)

| Milestone | What | Est. |
|---|---|---|
| **M1** ✅ DONE | Project setup: Expo app + Supabase + auth + role selection + navigation shell | Week 1 |
| **M2** ✅ DONE | Profiles: influencer profile + services editor + client profile + verification flow (manual) | Week 2 |
| **M3** ✅ DONE | Marketplace: search, filters, influencer pages | Week 3 |
| **M4** ✅ DONE | Orders + escrow: order flow, manual payment confirm, status machine, delivery proof, approve/dispute, wallet | Week 4–5 |
| **M5** ✅ DONE | Chat + contact-info filter (push notifications moved to M7 polish — needs EAS project) | Week 6 |
| **M6** ✅ DONE | Admin panel (verification, payments, disputes) — built into the app at /admin, passcode-gated | Week 7 |
| **M7** ✅ DONE (code) | Reviews, polish, APK build config ready — owner runs `eas login` + `eas build` for the APK | Week 8 |
| **M8** ✅ DONE (code) | Manual payment flow built (receipt + admin confirm); Supabase/Play Store steps in LAUNCH.md; gateway integration when merchant account ready | Week 9–10 |

(Estimates assume steady work; adjust as we go.)

---

## 13. Confirmed Decisions ✅ (owner approved 2026-07-22)

1. ✅ **Commission split: 10% influencer + 5% client** (~15% total per order)
2. ✅ **Android-first launch** (iOS in Phase 2)
3. ✅ **Pakistan first, PKR currency**
4. ✅ **MVP payments: manual transfer + admin confirm** (gateway in M8)

Still pending (needed before store release, not before build):
- App name + branding
- Company/bank account for escrow

---

## 14. Launch Marketing Strategy (solving the "empty marketplace" problem)

A marketplace has the classic **chicken-and-egg problem**: clients won't come without
influencers, influencers won't come without clients. Solution: **supply first** —
fill the app with verified influencers BEFORE chasing clients, because a full catalog
of influencers is itself the marketing material that attracts clients.

### Stage 0 — Pre-launch (while app is being built)

1. **Founding Influencer Program**
   - Personally invite 50–100 micro/mid influencers (10k–500k followers) via TikTok/IG DMs.
   - Offer: **0% commission for first 3 months** (or first 10 orders) + permanent
     **"Founding Creator" badge** + free featured placement forever.
   - Micro-influencers (10k–100k) are the sweet spot: they rarely get brand deals,
     reply to DMs, and will happily join anything that brings them paid work.
   - Simple pitch script: *"Hum aik app launch kar rahe hain jahan brands aap ko
     directly paid promotions dete hain, payment guaranteed (escrow). Early creators
     ke liye 0% commission. Verified profile banayein — 2 minute lagta hai."*
2. **Waitlist landing page** (1 simple page, free hosting)
   - "Pakistan's first influencer marketplace — get brand deals / find influencers."
   - Two buttons: "I'm an Influencer" / "I'm a Brand" → collects WhatsApp/email.
   - Share in relevant Facebook groups & communities.
3. **Social accounts for the app itself** (TikTok + Instagram)
   - Post before launch: behind-the-scenes, "how it works" clips, influencer marketing
     tips, price guides ("Pakistan mein 100k follower TikToker kitna charge karta hai?").
     This content ranks/spreads well and builds the audience that becomes users.

### Stage 1 — Launch (first 60 days)

**Getting influencers (supply):**
4. **Direct DM outreach at scale** — target niches with commercial demand first:
   food reviewers, tech/mobile reviewers, fashion, beauty, gaming. 20–30 DMs/day.
5. **Referral program (influencer→influencer)** — invite another creator, both get
   commission-free orders. Creators know creators; this compounds fast.
6. **Use our own product** — hire 3–5 of our founding influencers (real paid orders
   through the app) to make videos ABOUT the app: *"Brands ke deals ab is app pe milte
   hain, payment secure hoti hai."* Their followers ARE influencers-in-the-making and
   small business owners. This is the highest-leverage ad spend possible — and it
   produces our first real case studies.

**Getting clients (demand):**
7. **Local business direct outreach** — restaurants, clothing brands, mobile shops,
   salons, online stores in 1–2 launch cities. Pitch: *"500 verified TikTokers, prices
   from Rs 3,000, agar video na mile to full refund — payment escrow mein hoti hai."*
   The refund guarantee is the killer line for skeptical small businesses.
8. **First-order discount for clients** — e.g. 0% service fee + Rs 500 off first order.
   Cost is small; a client who completes one successful order usually repeats.
9. **Facebook groups & communities** — "Pakistani Startups", "Ecommerce Pakistan",
   seller groups: post case studies ("Is restaurant ne Rs 8,000 ki TikTok video se
   3x orders kiye"), not ads.
10. **WhatsApp Business catalog sharing** — small PK businesses live on WhatsApp;
    make every influencer profile shareable as a link/card that opens the app
    (deep link → Play Store if not installed). Every share = free distribution.

### Stage 2 — Growth (month 3+)

11. **Case studies engine** — after every successful campaign, ask both sides for a
    testimonial; turn the best into TikTok/IG content. Success stories are the #1
    converter for both sides.
12. **Leaderboards & levels** — "Top 10 creators this month" posts (creators reshare
    these themselves = free reach).
13. **ASO (Play Store)** — keywords: "influencer marketing Pakistan", "TikTok promotion",
    "brand deals", "paid collab". Screenshots showing escrow protection & verified badges.
14. **Micro-budget paid ads** (only after organic proof) — TikTok/Meta ads targeted at
    (a) small business owners for demand, (b) creator-interest audiences for supply.
    Start Rs 20–30k/month, scale only what converts.
15. **Agency/reseller angle** — small marketing agencies can manage campaigns for
    their clients through the app (they become repeat high-volume buyers).

### Launch metrics to watch
- Verified influencers count (target: 100 before public client push)
- First 50 completed orders (each one = a case study + 2 reviews)
- Order completion rate & dispute rate (trust health)
- Repeat-client rate (real marketplace health signal)
- Bypass reports (how well anti-leakage is working)

### Budget reality (bootstrap-friendly)

---

## 15. Dynamic Payment Methods — Plan (approved scope, 2026-07-22)

Owner requirement: admin-managed payment accounts. Multiple accounts stored, any number
can be active, users only see ACTIVE ones, admin can edit anytime.

### A. Database (new prefixed table)
`im_payment_methods`:
| column | type | notes |
|---|---|---|
| id | text pk | app-generated |
| method_type | text | check: 'easypaisa' / 'jazzcash' / 'bank' |
| account_title | text | e.g. "Arslan Ahmad" |
| account_number | text | wallet number or account no. |
| bank_name | text null | only for bank type |
| iban | text null | optional (owner adds later) |
| active | boolean | default true — ONLY active rows shown to users |
| sort_order | int | display order |
| created_at / updated_at | timestamptz | |

Seed row #1: Easypaisa · 03450776252 · Arslan Ahmad · active.
RLS: same MVP-permissive policy as other im_ tables.

### B. Repo layer
- `listActivePaymentMethods()` → client payment screen (active only, sorted)
- `adminListPaymentMethods()` → all rows
- `adminSavePaymentMethod()` → add + edit (same upsert)
- `adminSetPaymentMethodActive(id, bool)` → toggle
- `adminDeletePaymentMethod(id)`
- Demo-mode fallback: local list with one sample entry (app still works without backend)

### C. App changes
1. **Order payment screen** (`order/[id]` awaiting_payment block):
   - Static `PAYMENT_DETAILS` (from .env) REPLACED by fetched active methods
   - Each method = card: icon, type label, account title, number + copy button
   - If zero active methods → "Payments temporarily unavailable — contact support"
2. **Admin panel** new screen `/admin/payment-methods`:
   - List ALL methods, each with Active toggle switch + Edit + Delete
   - "Add payment method" form: type chips, title, number, bank name (bank only), IBAN optional
   - Dashboard entry card "Payment methods"
3. `src/lib/payment.ts` deprecated/removed (env var no longer needed).

### D. Supabase-related code gaps (fix in same pass)
1. **Image uploads** (CNIC, payment receipts): currently local device URIs —
   invisible to admin on another device in real mode. Fix: upload to Supabase
   Storage bucket `im-uploads` (public-read, unguessable uuid paths — MVP tradeoff,
   documented; private bucket + signed URLs when auth moves server-side).
   Touchpoints: verification screen (CNIC front/back), order payment (receipt),
   admin verification + payments queues (already render URLs — no change needed).
2. Marketplace in real mode starts EMPTY (demo influencers only show in demo mode) —
   correct behavior, noted.

### E. Sequence after implementation (owner-agreed)
1. ✅ Plan (this)
2. Implement A–D → typecheck → live test against real Supabase (add/edit/toggle
   methods in admin, verify user payment screen shows only active)
3. GitHub repo banana + push (keys .gitignore-protected; verify no secrets in history)
4. Owner: Vercel connect (build: `npx expo export -p web`, output dir: `dist`) → live URL
5. Complete end-to-end test (real DB, both roles + admin)
6. APK build (eas login + build) → phone testing
Everything in Stage 0–1 costs almost nothing except time + a few paid orders to our own
founding influencers (which double as product testing + marketing content). Paid ads
only start after organic case studies exist.
