# EQUORA
## USER JOURNEY SPECIFICATION

**Product:** Equora — The Web3 Equity Exchange  
**Document:** 04 — User Journey  
**Version:** 1.0  
**Status:** Draft  
**Frontend:** Next.js  
**Backend:** NestJS  
**Blockchain:** Stellar + Soroban

---

# 1. PURPOSE

This document defines the complete user journeys within Equora.

It describes how investors, issuers and administrators interact with the platform, including the actions they perform, the information they receive, the system responses and the expected outcomes.

The user journeys will guide:

- Frontend navigation.
- Page and component design.
- Backend API implementation.
- Authentication and authorization.
- Wallet interactions.
- Smart contract interactions.
- Error handling.
- Notifications.
- End-to-end testing.

The primary objective is to ensure that Equora delivers a coherent investment experience across its primary and secondary markets.

# 2. USER PERSONAS

## 2.1 Investor

An individual or institutional representative interested in acquiring equity in technology and Web3 companies.

Primary goals:

- Discover promising companies.
- Understand available equity offerings.
- Acquire company shares.
- Monitor portfolio holdings.
- Trade eligible shares.
- Track investment activity.

## 2.2 Issuer

A representative of a technology or Web3 company seeking to raise capital by offering company equity.

Primary goals:

- Establish a company profile.
- Present company information.
- Create equity offerings.
- Reach potential investors.
- Monitor fundraising progress.
- Manage offering activity.

## 2.3 Administrator

A platform operator responsible for reviewing companies, offerings and platform activity.

Primary goals:

- Review issuer submissions.
- Approve or reject companies.
- Review equity offerings.
- Manage demo eligibility.
- Monitor transactions.
- Maintain platform integrity.

# 3. APPLICATION ENTRY AND NAVIGATION

## 3.1 Public Entry Journey

The user visits Equora.

The landing experience should communicate:

- What Equora does.
- Why the platform exists.
- How company equity works.
- How investors participate.
- How companies raise capital.
- How Stellar powers ownership and settlement.

Primary calls to action:

- Explore Companies.
- Explore Markets.
- Get Started.
- List Your Company.

The public landing page should allow users to discover available companies and offerings without necessarily registering first.

## 3.2 Account Registration

User selects Get Started.

Steps:

1. User opens registration.
2. User enters required account information.
3. User submits registration.
4. Backend validates the information.
5. Account is created.
6. User is authenticated.
7. User selects or confirms their account purpose.

Possible account purposes:

- Investor.
- Issuer.

Administrator access must be assigned through privileged administrative procedures, never through public self-registration.

## 3.3 Login

Steps:

1. User enters credentials.
2. Frontend submits authentication request.
3. Backend validates credentials.
4. Session is established.
5. User is redirected according to their role.

Expected destinations:

- Investor → Investor overview.
- Issuer → Issuer overview.
- Administrator → Admin dashboard.

## 3.4 Account Recovery

If the user cannot access their account:

1. User selects Forgot Password.
2. User submits their registered email.
3. Backend initiates the recovery process.
4. User receives a recovery link or code.
5. User completes the verification process.
6. User sets a new password.
7. User returns to login.

Recovery tokens must expire and be single-use.

# 4. WALLET CONNECTION JOURNEY

Wallet connection is a separate process from account authentication.

## 4.1 Initial Connection

Entry points:

- Header wallet button.
- Subscription flow.
- Trading form.
- Portfolio page.

Steps:

1. User selects Connect Wallet.
2. Equora opens its custom wallet connection modal.
3. Available wallet providers are displayed.
4. User selects a wallet.
5. Wallet provider requests authorization.
6. User approves the connection.
7. Equora retrieves the Stellar public key.
8. The frontend verifies the expected network.
9. Wallet connection state is updated.
10. The connected wallet is displayed.

Wallet integration uses `@creit.tech/stellar-wallets-kit`.

## 4.2 Wallet Ownership Verification

If a wallet is being associated with an authenticated Equora account:

1. Backend generates a unique, expiring challenge.
2. Frontend requests the wallet to sign the challenge.
3. Backend verifies the signature.
4. Wallet association is created.
5. Wallet is marked as verified.

The application must not treat a wallet address supplied by the frontend as proof of wallet ownership.

## 4.3 Wallet Connection Failure

Possible scenarios:

- Wallet extension unavailable.
- Wallet provider rejects connection.
- User closes the modal.
- Unsupported network.
- Invalid or missing public key.
- Network connectivity failure.

Expected behavior:

- Display a clear error.
- Preserve the user's current page and form state.
- Allow retry.
- Do not create a false connected state.

## 4.4 Network Mismatch

If a user connects to a network other than the configured Stellar Testnet:

1. Detect the network mismatch.
2. Display the expected network.
3. Explain that the current action cannot proceed.
4. Allow the user to switch networks where supported.
5. Revalidate the network before preparing a transaction.

The interface must visibly identify Testnet and demo assets.

# 5. INVESTOR JOURNEY

# 5.1 Investor Overview

After authentication, the investor enters the dashboard.

The overview should provide:

- Portfolio summary.
- Total holdings.
- Number of companies held.
- Recent activity.
- Available equity offerings.
- Market highlights.
- Relevant notifications.

For a new investor with no holdings, display an empty state encouraging company discovery.

Primary actions:

- Explore Companies.
- Explore Markets.
- Connect Wallet.

# 5.2 Company Discovery

The investor opens Discover.

The interface displays a searchable company directory.

Available actions:

- Search by company name.
- Filter by industry.
- Filter by company stage.
- Filter by offering status.
- Sort available results.
- Switch between grid and list layouts.

Each company card displays:

- Logo.
- Company name.
- Sector.
- Description.
- Company stage.
- Available offering indicator.
- Valuation information where available.

User selects a company.

The system opens the company detail page.

## Alternative states

- No search results.
- No companies available.
- Company suspended.
- Company profile unavailable.
- Company has no active offering.

Each state must have a meaningful explanation and appropriate next action.

# 5.3 Company Detail Journey

The investor reviews a company's profile.

The page contains:

- Company overview.
- Business description.
- Industry.
- Website.
- Ecosystem.
- Company stage.
- Valuation information.
- Equity offerings.
- Company updates.

The investor can select an available offering.

If no offering is available, display the company's current listing status rather than an inactive subscription action.

# 5.4 Equity Offering Discovery

The investor opens an offering detail page.

The page displays:

- Company identity.
- Offering name.
- Share ticker.
- Share class.
- Price per share.
- Total shares available.
- Shares subscribed.
- Offering target.
- Fundraising progress.
- Company valuation.
- Equity percentage offered.
- Minimum subscription.
- Maximum subscription.
- Offering start and end dates.
- Eligibility information.
- Relevant disclosures.

The investor reviews the offering and selects Subscribe.

# 5.5 Primary-Market Subscription Journey

This is one of Equora's core user journeys.

### Step 1 — Start Subscription

Investor selects Subscribe.

The application checks:

- User authentication.
- Wallet connection.
- Network.
- Offering status.
- Investor eligibility.

### Step 2 — Enter Subscription

The investor enters either:

- Number of shares.
- Subscription amount.

The application calculates the corresponding quantity and total payment.

The interface displays:

- Share quantity.
- Price per share.
- Total payment.
- Available offering supply.
- Applicable demo fees.
- Estimated allocation.

### Step 3 — Review Subscription

The investor reviews a confirmation summary.

The summary must clearly state:

- Company.
- Offering.
- Share quantity.
- Share price.
- Total payment.
- Payment asset.
- Network.
- Demo-equity disclosure.

### Step 4 — Validate Subscription

Backend validates:

- Offering is open.
- Investor is eligible.
- Quantity is valid.
- Subscription limits are respected.
- Sufficient offering supply remains.
- Payment calculation is correct.

### Step 5 — Prepare Transaction

The backend prepares the subscription transaction.

The transaction is simulated using Stellar RPC.

If simulation fails, the investor receives an understandable error.

### Step 6 — Wallet Authorization

The frontend requests the wallet to sign.

The investor reviews and approves the transaction.

### Step 7 — Submit Transaction

The signed transaction is submitted to Stellar.

The application displays a pending state.

### Step 8 — Verify Confirmation

The application monitors the transaction.

Only after successful ledger execution and verification should the subscription be finalized.

### Step 9 — Allocation

The investor receives the corresponding demo equity tokens.

### Step 10 — Success

The investor sees:

- Subscription successful.
- Shares acquired.
- Company name.
- Quantity allocated.
- Transaction hash.
- Link to portfolio.

### Failure Scenarios

**Insufficient payment balance**

- Reject the subscription.
- Display the required amount and available balance.

**Offering closed**

- Reject the subscription.
- Display the current offering status.

**Insufficient offering supply**

- Recalculate available shares or reject the request.
- Do not issue excess shares.

**Wallet signature rejected**

- Return the investor to the subscription form.
- Preserve the entered values.

**Transaction fails**

- Mark the subscription as failed.
- Display the transaction error where available.
- Do not show shares as acquired.

**Transaction pending**

- Keep the subscription in a pending state.
- Allow the investor to revisit its status.
- Do not create a duplicate subscription automatically.

# 6. INVESTOR PORTFOLIO JOURNEY

## 6.1 Portfolio Overview

Investor opens Portfolio.

The application displays:

- Portfolio value where meaningful.
- Number of holdings.
- Companies held.
- Individual share balances.
- Reference share prices.
- Holding values.
- Relevant performance information.

All ownership balances must be reconciled with on-chain data.

## 6.2 Holding Details

Investor selects a holding.

The application displays:

- Company profile.
- Equity ticker.
- Share class.
- Quantity owned.
- Average acquisition price.
- Reference price.
- Holding value.
- Relevant transaction history.

The interface must distinguish between:

- Confirmed holdings.
- Pending allocations.
- Shares reserved for open sell orders.
- Shares available to trade.

## 6.3 Transaction History

The investor opens Activity.

The page displays:

- Subscriptions.
- Share allocations.
- Buy orders.
- Sell orders.
- Completed trades.
- Failed transactions.

Each relevant blockchain transaction should expose its Stellar transaction hash.

# 7. SECONDARY-MARKET TRADING JOURNEY

This is the second major investor journey.

## 7.1 Market Discovery

Investor opens Markets.

The interface displays available equity tokens.

Each listing should show:

- Company logo.
- Company name.
- Equity ticker.
- Reference price.
- Price movement where data exists.
- Trading status.
- Available buy and sell liquidity.

Investor selects an equity asset.

## 7.2 Equity Trading Page

The investor views the asset detail page.

Sections:

- Company identity.
- Share price.
- Price chart.
- Market statistics.
- Order book.
- Recent trades.
- Company information.
- Trading eligibility.
- Buy and Sell panel.

The investor can inspect the order book before placing an order.

## 7.3 Buy Order Journey

### Step 1 — Select Buy

Investor selects Buy.

### Step 2 — Select Order Type

The MVP supports Limit Orders.

### Step 3 — Enter Order Details

Investor enters:

- Share quantity.
- Maximum purchase price.

The application calculates the estimated payment requirement.

### Step 4 — Review Order

Display:

- Asset.
- Quantity.
- Limit price.
- Estimated total.
- Available payment balance.
- Payment asset.
- Applicable fees.
- Order expiration information.

### Step 5 — Validate Order

Backend validates:

- Investor eligibility.
- Asset trading status.
- Quantity.
- Price.
- Available payment balance.
- Existing payment reservations.

### Step 6 — Place Order

The order is recorded in the backend order book.

If the design uses a wallet-signed escrow or reservation transaction, the order must not become executable until that transaction is verified.

For an MVP using backend balance reservations, the order should still be checked against the actual on-chain balance at settlement.

### Step 7 — Matching

The matching engine checks compatible sell orders.

If a compatible order exists, the matching process generates a trade candidate.

If no compatible order exists, the buy order remains open.

### Step 8 — Settlement

The exchange settlement process is initiated.

The relevant wallet authorization is obtained according to the chosen settlement model.

Soroban validates and settles the transaction.

### Step 9 — Completion

After verified settlement:

- Buy order quantity is updated.
- Seller order quantity is updated.
- Trade is marked settled.
- Buyer holdings are updated.
- Seller payment balance is updated.
- Transaction history is updated.

## 7.4 Sell Order Journey

### Step 1 — Select Sell

Investor selects Sell.

### Step 2 — Enter Quantity

Investor enters the number of shares to sell.

### Step 3 — Set Limit Price

Investor specifies the minimum acceptable price.

### Step 4 — Validate Ownership

The application checks:

- Confirmed ownership.
- Available unreserved shares.
- Investor eligibility.
- Asset trading status.

### Step 5 — Review Order

Display:

- Share ticker.
- Quantity.
- Limit price.
- Estimated proceeds.
- Available shares.
- Relevant fees.
- Expiration information.

### Step 6 — Place Order

The backend records the sell order.

Shares must be reserved or otherwise secured under the selected order-custody model.

The same shares must not support multiple open sell orders.

### Step 7 — Matching

The matching engine checks compatible buy orders.

### Step 8 — Settlement

The Exchange contract executes the trade atomically.

### Step 9 — Completion

The seller sees:

- Shares sold.
- Execution price.
- Gross proceeds.
- Fees, if applicable.
- Net proceeds.
- Transaction hash.

# 8. ORDER MANAGEMENT JOURNEY

## 8.1 Open Orders

Investor opens Open Orders.

The interface displays:

- Asset.
- Side.
- Quantity.
- Remaining quantity.
- Limit price.
- Order status.
- Submission time.

## 8.2 Cancel Order

Investor selects an open order.

1. Application checks ownership.
2. Application checks current order status.
3. Cancellation is requested.
4. Backend prevents further matching of the cancellable quantity.
5. Any associated reservation is released when safe.
6. Order is marked cancelled.

If a trade has already entered an irreversible settlement stage, cancellation must be rejected or limited to the remaining unfilled quantity.

## 8.3 Partial Fill

If only part of an order executes:

- Filled quantity is recorded.
- Remaining quantity stays open.
- The order status becomes PARTIALLY_FILLED.
- The investor can view the completed trade and remaining order.

## 8.4 Fully Filled

When all order quantity has been successfully settled:

- Remaining quantity becomes zero.
- Order status becomes FILLED.
- The trade is added to transaction history.

A matched but unsettled order must not be shown as fully filled.

# 9. ISSUER JOURNEY

# 9.1 Issuer Registration

The issuer creates an Equora account and selects the issuer account purpose.

The application provides access to the issuer dashboard.

# 9.2 Company Creation

Issuer opens Company.

The issuer enters:

- Company name.
- Logo.
- Description.
- Website.
- Sector.
- Ecosystem.
- Company stage.
- Founding information.
- Relevant company information.

Issuer saves the draft.

# 9.3 Company Submission

Issuer submits the company profile for review.

The application:

1. Validates required information.
2. Changes company status to PENDING_REVIEW.
3. Records submission time.
4. Notifies administrators.
5. Displays submission status.

The issuer can review the submission but cannot publish it before approval.

# 9.4 Company Approval

Administrator reviews the company.

Possible outcomes:

- Approved.
- Rejected.
- Additional information requested.

Issuer receives a notification.

Approved company profiles become eligible for listing and offering creation.

# 9.5 Offering Creation

Issuer opens Offerings and selects Create Offering.

The issuer enters:

- Offering name.
- Share class.
- Ticker.
- Total shares.
- Price per share.
- Offering target.
- Equity percentage.
- Minimum subscription.
- Maximum subscription.
- Start and end dates.
- Eligibility requirements.

The application calculates and validates relevant offering information.

Issuer saves the offering as a draft.

# 9.6 Offering Submission

Issuer submits the offering.

The application:

1. Validates the offering.
2. Checks issuer permissions.
3. Checks company approval status.
4. Checks offering consistency.
5. Changes status to PENDING_REVIEW.
6. Notifies administrators.

# 9.7 Offering Approval and Publication

Administrator reviews the offering.

If approved:

- Offering status changes to the appropriate approved/open state.
- The offering becomes discoverable when its start conditions are met.
- The issuer can monitor subscriptions.

The application must distinguish approval from the actual opening of the subscription window.

# 9.8 Fundraising Dashboard

Issuer opens the offering dashboard.

Displays:

- Offering target.
- Total shares offered.
- Shares subscribed.
- Remaining shares.
- Subscription progress.
- Number of investors.
- Subscription activity.
- Offering status.

The issuer must not be able to arbitrarily modify confirmed allocations.

# 9.9 Offering Closure

When the offering closes:

- New subscriptions are rejected.
- Final allocation records are reconciled.
- Offering status is updated.
- Issuer can review the final results.

# 10. ADMINISTRATOR JOURNEY

## 10.1 Admin Login

Administrator authenticates through the assigned administrative account.

The application redirects to the administrative dashboard.

## 10.2 Admin Overview

Displays:

- Total users.
- Registered companies.
- Pending companies.
- Active offerings.
- Pending offerings.
- Recent transactions.
- Platform activity.

## 10.3 Company Review

Administrator opens pending company submissions.

Available actions:

- Review.
- Approve.
- Reject.
- Request additional information.

Every action must be recorded in the audit log.

## 10.4 Offering Review

Administrator opens pending offerings.

Available actions:

- Review offering parameters.
- Approve.
- Reject.
- Request changes.

An offering cannot be approved if the issuing company is not approved.

## 10.5 Eligibility Management

Administrator can:

- Add an eligible demo investor wallet.
- Review eligibility.
- Suspend eligibility.
- Restore eligibility where appropriate.

Changes must be recorded.

On-chain eligibility changes must be synchronized with the relevant contract state before they are represented as effective.

## 10.6 Transaction Monitoring

Administrator can review:

- Pending transactions.
- Confirmed transactions.
- Failed transactions.
- Unsettled trades.
- Transaction hashes.
- Relevant errors.

Administrative monitoring must not permit arbitrary modification of on-chain balances.

# 11. NOTIFICATION JOURNEYS

Users should receive notifications for relevant events.

## Investor notifications

- Account created.
- Wallet connected.
- Subscription submitted.
- Subscription confirmed.
- Share allocation completed.
- Subscription failed.
- Order placed.
- Order partially filled.
- Order filled.
- Order cancelled.
- Settlement completed.
- Settlement failed.

## Issuer notifications

- Company submitted.
- Company approved.
- Company rejected.
- Offering submitted.
- Offering approved.
- Offering rejected.
- New subscriptions received.
- Offering fully subscribed.
- Offering closed.

## Administrator notifications

- New company submission.
- New offering submission.
- Transaction failure requiring review.
- Eligibility change.
- Reconciliation discrepancy.

Notifications must reflect verified application events.

# 12. GLOBAL ERROR AND RECOVERY JOURNEYS

## 12.1 Network Failure

If the frontend cannot reach the API:

- Preserve unsaved form values where possible.
- Display a network error.
- Allow retry.
- Avoid duplicate submissions.

## 12.2 Session Expiration

If the user session expires:

- Attempt the supported session refresh.
- If refresh fails, request reauthentication.
- Preserve safe navigation context.
- Never expose protected information.

## 12.3 Wallet Disconnection

If the wallet disconnects:

- Update wallet state.
- Disable transaction actions.
- Preserve the current page.
- Require reconnection before signing.

## 12.4 Transaction Pending

If a transaction is submitted but not yet confirmed:

- Display pending status.
- Track the transaction.
- Allow the user to revisit its status.
- Avoid duplicate transaction submission.
- Do not update confirmed ownership prematurely.

## 12.5 Transaction Failure

If the transaction fails:

- Mark the operation as failed.
- Display a useful error.
- Preserve transaction evidence.
- Reconcile order and subscription reservations.
- Allow safe retry when appropriate.

## 12.6 Settlement Failure

If a trade fails settlement:

- Keep the failed trade record.
- Do not mark the order as successfully filled.
- Restore or release applicable reservations.
- Ensure the original order quantity is correctly reconciled.
- Allow a new valid matching attempt if the order remains open.

## 12.7 Duplicate Request

If a request is submitted repeatedly:

- Check its idempotency key.
- Return the existing operation where appropriate.
- Do not create duplicate orders, allocations or settlements.

# 13. USER JOURNEY STATE MACHINES

## 13.1 Company Lifecycle

DRAFT → PENDING_REVIEW → APPROVED

Alternative outcomes:

PENDING_REVIEW → REJECTED

APPROVED → SUSPENDED

## 13.2 Offering Lifecycle

DRAFT → PENDING_REVIEW → APPROVED → OPEN

Possible transitions:

OPEN → FULLY_SUBSCRIBED

OPEN → CLOSED

OPEN → PAUSED

PENDING_REVIEW → REJECTED

PAUSED → OPEN, where permitted.

## 13.3 Subscription Lifecycle

CREATED → PENDING_SIGNATURE → SUBMITTED → CONFIRMED

Alternative outcomes:

PENDING_SIGNATURE → CANCELLED

SUBMITTED → FAILED

SUBMITTED → EXPIRED

A subscription must not become CONFIRMED until its associated transaction and allocation are verified.

## 13.4 Order Lifecycle

OPEN → PARTIALLY_FILLED → FILLED

Alternative transitions:

OPEN → CANCELLED

OPEN → EXPIRED

OPEN → REJECTED

PARTIALLY_FILLED → CANCELLED

PARTIALLY_FILLED → EXPIRED

The remaining unfilled quantity must be handled separately from already settled fills.

## 13.5 Trade Lifecycle

MATCHED → SETTLEMENT_PENDING → SETTLED

Alternative:

SETTLEMENT_PENDING → FAILED

A trade must not be marked SETTLED based only on order matching or transaction submission.

# 14. PRIMARY USER JOURNEY FLOW

```mermaid
flowchart TD
    A[Investor visits Equora]
    B[Register or Login]
    C[Connect Stellar Wallet]
    D[Discover Companies]
    E[Select Company]
    F[Review Equity Offering]
    G[Subscribe]
    H[Validate Eligibility and Balance]
    I[Sign Transaction]
    J[Submit to Stellar]
    K{Transaction Confirmed?}
    L[Equity Tokens Allocated]
    M[Portfolio Updated]
    N[Investor Lists Shares]
    O[Another Investor Places Buy Order]
    P[Order Matching]
    Q[Soroban Settlement]
    R{Settlement Successful?}
    S[Update Both Portfolios]
    T[Display Failed Settlement and Reconcile]

    A --> B --> C --> D --> E --> F --> G --> H
    H --> I --> J --> K
    K -->|Yes| L --> M --> N --> O --> P --> Q --> R
    K -->|No| T
    R -->|Yes| S
    R -->|No| T
```

# 15. MVP JOURNEY PRIORITY

The following journeys are mandatory for the hackathon demonstration.

## P0 — Must Work

1. Investor registration and login.
2. Wallet connection.
3. Company discovery.
4. Company profile viewing.
5. Offering discovery.
6. Offering subscription.
7. Equity token allocation.
8. Portfolio ownership display.
9. Sell order creation.
10. Buy order creation.
11. Order matching.
12. Atomic settlement.
13. Transaction verification.
14. Unauthorized transfer rejection.

## P1 — Important

1. Issuer registration.
2. Company profile creation.
3. Offering creation.
4. Administrative review.
5. Open order management.
6. Partial fills.
7. Transaction notifications.
8. Search and filtering.
9. Mobile trading layout.

## P2 — Future Enhancements

1. Advanced portfolio analytics.
2. Advanced trading orders.
3. Automated market notifications.
4. Additional issuer workflows.
5. Institutional investor dashboards.
6. Production compliance workflows.
7. Corporate actions.

# 16. DEMONSTRATION JOURNEY

The final hackathon demonstration should use the following scenario.

### Participants

- Astra Robotics — fictional issuer.
- Investor A — initial subscriber and seller.
- Investor B — secondary-market buyer.
- Equora Administrator — reviewer.

### Demonstration sequence

1. Administrator approves Astra Robotics.
2. Astra Robotics creates an equity offering.
3. Administrator approves the offering.
4. Investor A connects a Stellar Testnet wallet.
5. Investor A discovers Astra Robotics.
6. Investor A subscribes to the offering.
7. Soroban issues demo equity tokens.
8. Investor A views the shares in their portfolio.
9. Investor A creates a sell order.
10. Investor B connects another wallet.
11. Investor B discovers Astra Robotics in Markets.
12. Investor B places a compatible buy order.
13. Equora matches the orders.
14. The exchange contract executes settlement.
15. Investor B receives shares.
16. Investor A receives payment.
17. Both portfolios update.
18. The transaction is verified through Stellar Testnet.

### Final demonstration result

The demonstration must show a complete investment lifecycle:

Company fundraising → Equity issuance → Ownership → Secondary trading → Settlement.

# 17. USER EXPERIENCE REQUIREMENTS

Every major journey must include:

- Loading state.
- Empty state.
- Success state.
- Failure state.
- Pending state where applicable.
- Appropriate confirmation.
- Clear next action.

Financial operations must always provide sufficient information for the user to understand what they are authorizing.

The interface should never suggest that a transaction is complete before its actual completion has been verified.

The design must follow the Equora Design Language and Rules document.

# 18. ACCEPTANCE CRITERIA

The User Journey implementation is complete when:

- Investors can register and log in.
- Investors can connect and disconnect wallets.
- Investors can discover companies and offerings.
- Investors can subscribe to an offering.
- Confirmed allocations appear in portfolios.
- Investors can place buy and sell orders.
- The matching engine handles compatible orders correctly.
- Investors can cancel eligible open orders.
- Soroban executes successful atomic settlements.
- Failed settlements are reconciled safely.
- Issuers can create companies and offerings.
- Administrators can review and approve submissions.
- Notifications reflect verified events.
- Users can access transaction evidence.
- Critical error and recovery journeys are implemented.

---

**Equora — Own a piece of what comes next.**