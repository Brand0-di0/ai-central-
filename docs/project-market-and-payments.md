# AIC Project Market and Payments

## Current implementation boundary

The `aic-foundation` branch contains the Project Market UI in `index.html`. It reads and writes the planned `public.projects` table. The connected Supabase project currently has only `profiles` and `posts`, so cross-user listing creation is intentionally unavailable until the database schema is reviewed and installed.

Paid project cards may display a creator's asking price, but there is no checkout, payment capture, purchase entitlement, download escrow, refund, or payout code. Do not represent a listing as purchased.

## Listing model

Each listing should have:
- UUID primary key
- `owner_id` referencing `auth.users(id)`
- title, description, category
- project URL or later a private Storage asset reference
- integer price in kuruş (not floating-point TL) for real commerce
- currency code (TRY initially)
- publication status and moderation status
- created/updated timestamps

The current UI uses `price_try` in whole TL for the prototype only. Before real payments, migrate to integer minor units (kuruş), add currency and immutable price snapshots to order records.

## Proposed marketplace commission

Initial product proposal: 30% AIC platform fee, 70% creator share. Example: for a 10 TL completed sale, the illustrative split is 3 TL AIC and 7 TL creator before any payment-provider, tax, refund, chargeback, or other legally required deductions.

The percentage must be configurable by platform administrators and disclosed to creators before they publish. It must be stored as a snapshot on each order so later fee changes do not alter prior transactions.

## Required real-payment architecture

Do not implement a client-side "paid" flag. A secure release needs:
1. A supported payment provider and an eligible, verified adult/legal merchant account where required.
2. Server-side checkout creation; never put provider secret keys in the browser or GitHub.
3. Provider-signed webhook verification on a trusted server/Edge Function.
4. An order ledger with pending, paid, refunded, disputed, and cancelled states.
5. Immutable item-price and commission snapshots.
6. Seller identity/eligibility checks, payout onboarding, tax and consumer-law review.
7. Refund, chargeback, moderation, copyright complaint, and seller dispute handling.
8. Entitlement checks before private project files are delivered.
9. Audit events and idempotency protection so webhook retries cannot double-credit a seller.

The creator's account balance should not be treated as withdrawable money until the payment provider confirms settlement and all applicable holds are satisfied.

## Privacy and security

- Public listings expose only fields intended for public discovery.
- Draft and private projects are visible only to their owner and explicitly authorized collaborators.
- Enable RLS on every exposed table.
- A creator can update or delete only their own listings.
- Public/anonymous users may read only published and approved listings.
- A user cannot set owner_id, moderation state, payment state, commission, or payout balance for another account.
- Never trust client-supplied prices or payment success callbacks.
- Do not store payment card details.

## Age and launch gate

AIC must not bypass a payment provider's age, identity, or merchant eligibility rules. If the platform owner or a creator is under the provider's required age, use a legally eligible parent/guardian or adult business representative where the provider and local law permit it. No workaround using false identity or another person's credentials.

This document is a product/security specification, not a claim that payment processing is live.


## Provider-neutral payment foundation

The detailed implementation blueprint is in [payment-provider-architecture.md](./payment-provider-architecture.md). The implementation must remain provider-neutral until a provider confirms, in writing, that it will onboard the legally eligible marketplace operator and supports the required seller/submerchant settlement model.

### Current provider assessment (13 December 2026)

- **Papara:** Its official merchant pages currently advertise online card/Papara acceptance and API-based mass payouts to bank or Papara accounts. This is promising for collection and later transfers, but those pages do not by themselves confirm a compliant marketplace split-payment/submerchant product for AIC. Treat Papara as a candidate, not as an approved integration.
- **NomuPay Türkiye:** Its official marketplace page describes merchant onboarding, marketplace payment acceptance, seller commission payouts and reporting. This is a strong candidate to ask about for the marketplace model.
- **Paynkolay:** Its official marketplace integration documentation describes payment collection and distribution between sellers and the marketplace. Confirm current licensing scope, contract eligibility, age/legal-representative requirements, fees, settlement and refund handling directly before selection.

Provider selection is not based only on whether a personal wallet account works. It depends on the legal merchant entity, marketplace contract, seller onboarding, split settlement, refunds/chargebacks, and supported payout destinations. Do not route commercial revenue through a personal account to evade limits or eligibility requirements.

No provider credentials, payment endpoints, checkout, webhook, or live transfer are configured in this branch.
