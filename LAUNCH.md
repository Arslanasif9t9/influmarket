# InfluMarket — Launch Checklist (M8)

The app code is COMPLETE. These are the owner's steps to go from demo to live.
Do them in order — each unlocks the next.

---

## Step 1 — Connect the real backend (Supabase) ✅ DONE (2026-07-22)

Connected to the owner's EXISTING Supabase project with a safe `im_` prefix:
- All 9 tables created as `im_users`, `im_orders`, `im_services`, etc. —
  **zero impact on existing tables** (schema: [`supabase/schema_im.sql`](supabase/schema_im.sql)).
- **Custom authentication** (owner's requirement): NO Supabase Auth. Users live in
  `im_users` with salted SHA-256 password hashes; sessions are stored on-device.
- `mobile/.env` filled with project URL + anon key (`.env` is git-ignored).
- Verified end-to-end: real signup → row in `im_users` → wrong password rejected →
  login OK → influencer profile row created. Test data cleaned up.

> ⚠ Old `supabase/schema.sql` (Supabase-Auth version) is kept for reference only — do NOT run it.

## Step 2 — Escrow accounts ✅ DONE (2026-07-22)

Payment accounts are now DYNAMIC — managed in **Admin → Payment methods**
(add/edit/delete/toggle; clients only see ACTIVE ones at checkout).
- Seeded: Easypaisa · 03450776252 · Arslan Ahmad · active
- Table: `im_payment_methods` · CNIC + receipt images now upload to the
  `im-uploads` storage bucket (visible to admin from any device).
- Add bank/IBAN later anytime from the admin panel — no code change needed.
- Money flow: client transfers → admin confirms in **Admin → Payments** → escrow funded →
  order completes → payout via **Admin → Withdrawals**.

## Step 3 — Build & test the real APK 📱

```
cd mobile
npx eas-cli login
npx eas-cli build --platform android --profile preview
```
- Install on real phones. Test: signup (both roles), verification, order + receipt upload,
  admin confirm, delivery, approval, wallet, withdrawal, chat filter.
- Invite 5–10 trusted testers (founding influencers from PLANNING.md §14 Stage 0!).

## Step 4 — Play Store release 🏪

1. Google Play Console account — one-time $25 — https://play.google.com/console
2. Production build (AAB): `npx eas-cli build --platform android --profile production`
3. Play Console → Create app → upload AAB to **Internal testing** first, then Production.
4. Store listing needs:
   - App name: InfluMarket (or final brand name — decide now, hard to change later!)
   - Short + full description (use PLANNING.md §1 vision text)
   - Screenshots (phone: welcome, marketplace, influencer profile, order escrow screen)
   - Feature graphic 1024×500, privacy policy URL (host a simple page)
5. Content rating questionnaire + data-safety form (declare: email, name, CNIC for KYC).
6. Review takes ~1–7 days.

## Step 5 — Payment gateway (replaces manual payments) 💳

When volume justifies it:
- **Safepay** (https://getsafepay.com) or **PayFast** — apply for a merchant account
  (needs company registration + bank account).
- Integration point is ready: `src/lib/payment.ts` + the `awaiting_payment` order status.
  The gateway callback should do what **Admin → Payments → Confirm** does
  (set order to `awaiting_acceptance`).

## Step 6 — Before public marketing 🛡

- [ ] Replace admin passcode with real admin auth (Supabase role/claims)
- [ ] Repeat the chat contact-info filter server-side (edge function) so a modified
      client can't bypass it
- [ ] Add a status-transition validation trigger on `orders` (see note in schema.sql)
- [ ] Terms of Service + Privacy Policy pages (off-platform dealing = ban clause!)
- [ ] Push notifications (expo-notifications + EAS credentials)
- [ ] Then run PLANNING.md §14 marketing Stage 0–1 🚀

---

## Current status

| Piece | Status |
|---|---|
| Mobile app (all 8 milestones) | ✅ Code complete |
| Database schema | ✅ Ready to run (schema.sql) |
| Demo mode | ✅ Fully working without backend |
| Manual payment flow | ✅ Built (receipt upload + admin confirm) |
| Supabase connected (im_ prefix, custom auth) | ✅ Done 2026-07-22 |
| Escrow accounts (admin-managed) | ✅ Done 2026-07-22 |
| APK on real devices | ⬜ Owner: Step 3 |
| GitHub repo (private) | ✅ github.com/Arslanasif9t9/influmarket |
| Vercel live (web + admin) | ✅ influmarket9t9.vercel.app — full E2E tested 2026-07-22 |
| Play Store | ⬜ Owner: Step 4 |
