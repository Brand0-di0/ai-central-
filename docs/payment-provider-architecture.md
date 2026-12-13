# AIC Provider-Neutral Payment Foundation

**Status:** design and repository foundation only. No live checkout, payment capture, payout, or production database change is enabled.

## 1. Goal

AIC Project Market needs to accept buyer payments, record the platform commission, calculate creator proceeds, handle refunds and disputes, and later settle funds to eligible sellers. AIC must not become a wallet or hold customer funds itself unless it has the legal authorization to do so. The payment provider and legally eligible marketplace operator must own the regulated payment and settlement functions.

The application therefore integrates a **payment provider adapter** rather than embedding Papara or another provider throughout the product.

## 2. Provider adapter contract

The application-level interface should expose only these operations:

- `createCheckout(orderId, amountMinor, currency, returnUrls)`
- `verifyWebhook(rawBody, headers)`
- `parseWebhook(event)`
- `getPaymentStatus(providerPaymentId)`
- `requestRefund(providerPaymentId, amountMinor, idempotencyKey)`
- `createSellerOnboardingLink(sellerId)` (only if supported by the contracted provider)
- `requestPayout(sellerId, amountMinor, idempotencyKey)` (only if supported and legally approved)

A provider adapter must declare capabilities explicitly: card checkout, Papara/wallet checkout, marketplace split, seller onboarding, individual seller payout, business payout, partial refunds, chargebacks/disputes, and signed webhooks. Unsupported operations must fail closed; never simulate a successful payment or payout.

The first implementation should have a `mock` adapter for development only. It must be impossible to select it in production or to grant real purchase access from a mock event.

## 3. Provider assessment

### Papara — candidate, not yet selected

Papara's official merchant pages currently describe:
- Online payments through virtual POS and Papara Checkout.
- Merchant payment acceptance through Papara and cards.
- API-based mass payouts to bank accounts or Papara accounts.

References:
- https://www.papara.com/merchant
- https://www.papara.com/accept-payments-online

These public pages do **not** establish that AIC can use a marketplace split-payment/submerchant product, onboard third-party creators, or automatically divide each sale between AIC and creators. Before selecting Papara, the legally eligible marketplace operator must obtain written confirmation of:
1. Marketplace/platform business-model acceptance.
2. Whether sellers must be submerchants and how they are onboarded/KYC-verified.
3. Whether split settlement is supported at checkout or only later mass payouts.
4. Whether individual creators can receive payouts and which account types are eligible.
5. Refunds, chargebacks, reserves, settlement timing, fees, limits and API/webhook documentation.
6. Merchant age, legal entity, authorized signatory and guardian/representative requirements.

A personal Papara account working normally is not evidence that a personal account can receive marketplace business proceeds or bypass account limits.

### Other candidates to contact

- **NomuPay Türkiye:** Its official marketplace page describes seller onboarding, payment acceptance, commission payouts and reporting: https://www.nomupay.com.tr/en/local-payment-services/marketplace-payment-solutions/
- **Paynkolay:** Its official marketplace integration documentation describes collecting card payments and distributing proceeds between sellers and the marketplace: https://www.paynkolay.com.tr/entegrasyon/36-marketplace-payment

These are leads for a formal provider review, not endorsements or confirmation that AIC qualifies. Check the provider's current TCMB authorization/scope, legal contracting entity, marketplace product, fees and eligibility before integration.

## 4. Order and ledger model

Use integer minor units (TRY kuruş), never floating-point TL. Suggested tables, to be reviewed before any migration:

### `marketplace_orders`
- `id` UUID primary key
- `buyer_id`, `seller_id`
- `listing_id`
- `currency` (TRY initially)
- `item_amount_minor`
- `provider_fee_minor` (recorded when known)
- `platform_fee_minor`
- `seller_net_minor`
- `commission_rate_bps` (basis points; e.g. 3000 = 30%)
- immutable title, price and fee snapshots
- `status`: created, checkout_pending, paid, partially_refunded, refunded, disputed, cancelled, failed
- provider name, provider order/payment references (no secrets)
- timestamps

### `payment_events`
- provider, unique provider event ID, event type, related order, received timestamp, verification result, sanitized payload metadata
- Unique constraint on (provider, provider_event_id) to make webhook retries idempotent.
- Do not store full card numbers, CVV, bank credentials, API secrets or unnecessary personal data.

### `ledger_entries`
Append-only financial record with order, account type, direction, integer amount, currency, source event and timestamp. Corrections use compensating entries; do not edit or delete historic financial entries. Ledger entries are not proof that money has settled.

### `seller_settlements`
Track provider settlement/payout reference, seller, amount, currency, status, failure reason code and timestamps. A seller balance is only an internal payable calculation, not a withdrawable wallet balance or stored-value account.

### `refunds_and_disputes`
Track requested and confirmed refunds, partial refunds, chargebacks, evidence deadlines and provider references. Every state transition must be auditable.

## 5. Payment lifecycle

1. Buyer requests checkout for a published listing.
2. Trusted server loads the listing price and current approved commission rule; it ignores client-supplied price, seller ID, commission and paid status.
3. Server creates a pending order and provider checkout session.
4. Buyer pays on the provider-hosted checkout page.
5. Provider calls the AIC webhook.
6. Webhook verifies the provider signature against the exact raw request body, validates amount/currency/order reference, and deduplicates the provider event.
7. Only a verified successful payment event can move the order to paid and grant the purchase entitlement.
8. Seller proceeds become payable only after provider settlement and required risk/hold checks.
9. Refund, dispute or chargeback events create compensating ledger entries and revoke/adjust entitlements according to policy.
10. Payout requests are made only through the provider's contracted marketplace/payout product and are reconciled against provider confirmation.

The browser return URL is informational only. It must never mark an order paid.

## 6. Security boundaries

- Provider secret keys and webhook secrets live only in server-side secrets/Edge Function environment variables.
- Never put provider secrets, Supabase secret/service-role keys, or webhook signing keys in `index.html`, browser storage, GitHub, logs or client-visible errors.
- Keep the browser on the Supabase publishable key and enforce RLS on every exposed table.
- Buyers can read only their own orders; sellers can read only their own sales/settlement summaries; platform finance/admin access is restricted to trusted server-side roles.
- Clients cannot create payment events, mark orders paid, edit ledger entries, set settlement status, or change commission snapshots.
- Verify every webhook signature, amount, currency, provider account, order reference and event ID.
- Use idempotency keys for checkout, refund and payout operations.
- Rate-limit checkout creation and payout requests; log security-relevant events without logging secrets.
- Do not create a general-purpose user wallet or let users transfer balances between each other.
- Do not store or process raw payment card data.

## 7. Legal and launch gates

Before accepting real payments:
- The marketplace operator must be a legally eligible entity/person under Turkish law and the provider's underwriting rules.
- A 15-year-old owner cannot bypass age, identity, tax, merchant or contract requirements. A parent/guardian or other adult representative may participate only where law and provider terms permit, with transparent ownership and responsibilities.
- Confirm marketplace, consumer protection, distance-sales, refund, tax, invoicing, withholding and personal-data obligations with qualified local professionals.
- The provider must approve the actual marketplace model and seller payout flow in writing.
- Complete sandbox tests for success, failure, duplicate webhooks, altered amounts, refunds, chargebacks, delayed settlement and payout failures.
- Keep live mode disabled until the legal and technical launch checklist is signed off.

## 8. Build sequence

1. Keep the current Project Market UI in display-only mode for paid listings.
2. Review and approve the database model and RLS policy matrix.
3. Create schema migrations through the Supabase CLI workflow and test them before production approval.
4. Implement server-side order creation and the mock-only test adapter.
5. Contact providers and choose one only after written marketplace/seller-payout confirmation.
6. Implement the chosen provider adapter and signed webhook handler in Supabase Edge Functions.
7. Add entitlement checks, refunds, settlement reconciliation and admin audit views.
8. Enable live checkout only after provider approval, legal review and explicit production authorization.

**Current state:** steps 1 and the design portion of step 2 only. No live payment route exists.
