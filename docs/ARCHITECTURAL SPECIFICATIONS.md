# EQUORA
## ARCHITECTURAL SPECIFICATIONS

**Product:** Equora — The Web3 Equity Exchange  
**Document:** 03 — Architectural Specifications  
**Version:** 1.0  
**Status:** Draft  
**Frontend:** Next.js + TypeScript  
**Backend:** NestJS + TypeScript  
**Database:** PostgreSQL  
**ORM:** Prisma  
**Blockchain:** Stellar  
**Smart Contracts:** Soroban + Rust  
**Wallet Integration:** `@creit.tech/stellar-wallets-kit`  
**Deployment:** Vercel + Railway

---

# 1. ARCHITECTURE OVERVIEW

## 1.1 Architectural Objective

Equora will use a modular, API-driven architecture with a clear separation between:

1. Frontend presentation.
2. Backend business logic.
3. Persistent application data.
4. Blockchain interactions.
5. Smart contract execution.
6. External wallet authorization.

The architecture must support the complete equity investment lifecycle, from company registration and equity issuance to secondary-market trading and on-chain settlement.

The backend will coordinate application workflows, maintain the order book, validate business rules and interact with Stellar.

Soroban smart contracts will enforce critical on-chain ownership, issuance and settlement rules.

PostgreSQL will maintain application records and operational state, but it will not be treated as the authoritative source of on-chain ownership.

## 1.2 Architectural Principles

- Modular monolith for the backend.
- Feature-oriented frontend architecture.
- API-first communication.
- PostgreSQL for persistent application data.
- Soroban for programmable ownership and settlement.
- Wallet-controlled transaction authorization.
- Explicit separation of order matching and trade settlement.
- Event-driven processing for asynchronous blockchain operations.
- Idempotent transaction processing.
- On-chain verification before finalizing trade records.
- Shared types and schemas where appropriate.
- No unnecessary microservices during the MVP.

## 1.3 High-Level Architecture

```mermaid
flowchart TD
    U[Investor / Issuer / Admin]
    W[Next.js Application]
    R[Redux Toolkit / RTK Query]
    WK[Stellar Wallets Kit]
    API[NestJS REST API]

    AUTH[Authentication]
    ISS[Company and Offering Modules]
    PORT[Portfolio Module]
    ORD[Order Management]
    MATCH[Matching Engine]
    STELLAR[Stellar Integration]
    TX[Transaction Processor]

    DB[(PostgreSQL)]
    JOB[Background Worker]
    RPC[Stellar RPC]
    SOROBAN[Soroban Contracts]
    LEDGER[Stellar Ledger]

    U --> W
    W --> R
    W --> WK
    R <--> API

    API --> AUTH
    API --> ISS
    API --> PORT
    API --> ORD

    ORD --> MATCH
    MATCH --> TX
    TX --> STELLAR

    AUTH --> DB
    ISS --> DB
    PORT --> DB
    ORD --> DB
    TX --> DB

    JOB --> DB
    JOB --> STELLAR
    STELLAR --> RPC
    WK --> RPC
    RPC --> SOROBAN
    SOROBAN --> LEDGER
```

The wallet signs user-authorized transactions. The backend coordinates business workflows and may submit prepared transactions where the required authorization has been supplied. It must never impersonate a user's wallet.

---

# 2. SYSTEM COMPONENTS

## 2.1 Frontend Application

The frontend will be developed with Next.js using the App Router.

Responsibilities:

- Render the application interface.
- Manage navigation.
- Handle user interactions.
- Manage authentication state.
- Connect Stellar wallets.
- Retrieve application data.
- Display company and offering information.
- Display investor portfolios.
- Submit trading orders.
- Request wallet signatures.
- Display transaction status.
- Display errors, loading states and notifications.

The frontend must not directly access PostgreSQL or contain privileged blockchain credentials.

### Frontend libraries

| Responsibility | Technology |
|---|---|
| Framework | Next.js |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| Animation | Motion Primitives |
| Visual effects | Magic UI |
| Charts | Tremor |
| Global state | Redux Toolkit |
| Server state | RTK Query |
| Wallet | Stellar Wallets Kit |
| Blockchain SDK | Stellar TypeScript SDK |
| Icons | Web3Icons |

## 2.2 Backend Application

The backend will be a NestJS modular monolith.

Responsibilities:

- Authentication and authorization.
- User and wallet management.
- Company management.
- Offering management.
- Investor eligibility.
- Subscription processing.
- Portfolio aggregation.
- Order management.
- Order matching.
- Transaction coordination.
- Blockchain interaction.
- Transaction verification.
- Notifications.
- Administrative operations.

The backend will expose versioned REST endpoints.

Initial API prefix:

`/api/v1`

## 2.3 Database

PostgreSQL will store:

- Users.
- User roles.
- Wallet associations.
- Companies.
- Company members.
- Offerings.
- Subscriptions.
- Investor eligibility.
- Orders.
- Trades.
- Transaction records.
- Notifications.
- Administrative audit logs.

Database records must distinguish between pending, submitted, confirmed and failed blockchain operations.

## 2.4 Blockchain Integration

Stellar will provide:

- Wallet connectivity.
- Transaction signing.
- Contract invocation.
- Token balance retrieval.
- Transaction submission.
- Ledger confirmation.
- On-chain ownership verification.

Soroban will provide programmable equity-token behavior, offering logic and exchange settlement.

---

# 3. FRONTEND ARCHITECTURE

## 3.1 Application Structure

The frontend should use a feature-oriented structure.

```text
apps/web/
├── app/
│   ├── (public)/
│   │   ├── page.tsx
│   │   └── companies/
│   │
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   │
│   ├── (investor)/
│   │   ├── overview/
│   │   ├── discover/
│   │   ├── markets/
│   │   ├── portfolio/
│   │   └── activity/
│   │
│   ├── (issuer)/
│   │   ├── overview/
│   │   ├── company/
│   │   ├── offerings/
│   │   └── investors/
│   │
│   ├── (admin)/
│   │   ├── overview/
│   │   ├── companies/
│   │   ├── offerings/
│   │   └── transactions/
│   │
│   ├── layout.tsx
│   └── globals.css
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── navigation/
│   ├── wallet/
│   ├── charts/
│   └── shared/
│
├── features/
│   ├── auth/
│   ├── companies/
│   ├── offerings/
│   ├── portfolio/
│   ├── trading/
│   ├── wallet/
│   └── transactions/
│
├── hooks/
├── lib/
├── providers/
├── services/
├── store/
├── styles/
└── types/
```

Route groups are organizational and do not expose their names in URLs.

## 3.2 State Management

Redux Toolkit will manage shared client-side application state.

RTK Query will manage API communication, caching, invalidation and server-data synchronization.

### Suggested Redux slices

- `authSlice`
- `walletSlice`
- `uiSlice`
- `tradingSlice`

Only genuinely shared client-side state should be stored in Redux.

API entities such as companies, offerings, orders and transactions should primarily be managed through RTK Query.

### RTK Query API organization

- `authApi`
- `companiesApi`
- `offeringsApi`
- `portfolioApi`
- `tradingApi`
- `transactionsApi`
- `adminApi`

### State management rules

- Do not duplicate RTK Query data in Redux slices.
- Keep transient form state local where appropriate.
- Wallet connection state should be synchronized with the wallet SDK.
- Invalidate relevant cached queries after successful mutations.
- Use polling or explicit refresh for blockchain transaction status where needed.
- Never treat optimistic UI updates as proof of successful blockchain settlement.

## 3.3 Rendering Strategy

Use server rendering where it benefits public company and offering discovery pages.

Use client components for:

- Wallet interactions.
- Trading forms.
- Interactive charts.
- Order book interactions.
- Portfolio actions.
- Real-time or frequently refreshed market information.

The frontend should not unnecessarily make the entire application client-rendered.

## 3.4 Wallet Integration Architecture

The wallet integration layer should isolate wallet-specific behavior.

Suggested structure:

```text
features/wallet/
├── components/
│   ├── connect-wallet-modal.tsx
│   ├── wallet-provider-list.tsx
│   └── connected-wallet.tsx
│
├── hooks/
│   ├── use-wallet.ts
│   └── use-wallet-transaction.ts
│
├── services/
│   ├── wallet-kit.ts
│   └── wallet-adapter.ts
│
├── store/
│   └── wallet-slice.ts
│
└── types/
```

The wallet adapter should provide a consistent interface for:

- Connect.
- Disconnect.
- Get public key.
- Sign transaction.
- Retrieve connection status.

The application should not assume every wallet supports identical signing behavior.

The wallet SDK must be integrated according to its installed version and supported transaction-signing methods.

---

# 4. BACKEND ARCHITECTURE

## 4.1 NestJS Module Structure

```text
apps/api/src/
├── main.ts
├── app.module.ts
│
├── common/
│   ├── decorators/
│   ├── guards/
│   ├── filters/
│   ├── interceptors/
│   ├── pipes/
│   └── utils/
│
├── config/
│
├── database/
│
├── auth/
├── users/
├── wallets/
├── companies/
├── offerings/
├── investors/
├── eligibility/
├── subscriptions/
├── portfolio/
├── orders/
├── matching/
├── trading/
├── stellar/
├── transactions/
├── notifications/
├── admin/
└── audit/
```

Each module should own its business logic and expose services or interfaces to other modules.

Avoid allowing unrelated modules to directly manipulate one another's database records.

## 4.2 Module Responsibilities

### AuthModule

- Registration.
- Login.
- Logout.
- Token/session management.
- Password recovery.
- Authentication guards.

### UsersModule

- User profiles.
- User preferences.
- Role assignment.
- Account status.

### WalletsModule

- Wallet association.
- Wallet verification.
- Public-key management.
- Wallet ownership verification.

### CompaniesModule

- Company registration.
- Company profiles.
- Company information updates.
- Issuer ownership.
- Company review workflow.

### OfferingsModule

- Offering creation.
- Offering validation.
- Offering publication.
- Offering status transitions.
- Offering detail retrieval.

### EligibilityModule

- Investor allowlist.
- Issuer eligibility.
- Asset transfer eligibility.
- Administrative eligibility management.

### SubscriptionsModule

- Subscription requests.
- Subscription validation.
- Allocation records.
- Subscription status tracking.

### PortfolioModule

- Token balance retrieval.
- Holding aggregation.
- Portfolio valuation using available reference prices.
- Transaction history aggregation.

### OrdersModule

- Order creation.
- Order cancellation.
- Order validation.
- Order status management.

### MatchingModule

- Order book management.
- Price-time matching.
- Partial-fill calculation.
- Trade candidate generation.
- Matching concurrency control.

### TradingModule

- Trade orchestration.
- Settlement instruction generation.
- Trade state management.

### StellarModule

- Stellar RPC integration.
- Soroban contract interaction.
- Transaction preparation.
- Simulation.
- Transaction submission.
- Transaction confirmation.
- Contract queries.

### TransactionsModule

- Transaction records.
- Transaction lifecycle.
- Hash tracking.
- Confirmation status.
- Reconciliation.

### NotificationsModule

- In-app notifications.
- Transaction notifications.
- Order notifications.

### AdminModule

- Issuer review.
- Offering review.
- User administration.
- Platform monitoring.

### AuditModule

- Administrative action records.
- Important application events.
- Security-relevant activity.

---

# 5. DATABASE ARCHITECTURE

## 5.1 Database Design Principles

- Use PostgreSQL.
- Use Prisma ORM.
- Use UUID primary keys for application entities.
- Store financial amounts using appropriate exact decimal or integer representations.
- Store blockchain identifiers as strings.
- Use explicit enums for state machines.
- Add database indexes for frequently queried fields.
- Use transactions for operations that require multiple related database updates.
- Avoid storing secrets or private keys.
- Maintain a clear separation between application records and on-chain facts.

## 5.2 Core Entities

### User

Represents an Equora account.

Fields:

- id
- email
- passwordHash
- displayName
- status
- createdAt
- updatedAt

### UserRole

Represents a user's application role.

Fields:

- id
- userId
- role

Roles:

- INVESTOR
- ISSUER
- ADMIN

### Wallet

Represents an associated Stellar wallet.

Fields:

- id
- userId
- publicKey
- network
- walletProvider
- isVerified
- createdAt

A wallet public key must be unique for the relevant network and association rules.

### Company

Fields:

- id
- name
- slug
- description
- logoUrl
- website
- sector
- stage
- ecosystem
- valuation
- currency
- status
- createdBy
- createdAt
- updatedAt

Company status:

- DRAFT
- PENDING_REVIEW
- APPROVED
- REJECTED
- SUSPENDED

### CompanyMember

Fields:

- id
- companyId
- userId
- role
- createdAt

### EquityOffering

Fields:

- id
- companyId
- name
- ticker
- shareClass
- totalShares
- availableShares
- pricePerShare
- offeringTarget
- equityPercentage
- minimumSubscription
- maximumSubscription
- startDate
- endDate
- status
- tokenContractId
- offeringContractId
- createdAt
- updatedAt

Offering status:

- DRAFT
- PENDING_REVIEW
- OPEN
- FULLY_SUBSCRIBED
- CLOSED
- PAUSED
- REJECTED

### InvestorEligibility

Fields:

- id
- userId
- walletAddress
- eligibilityStatus
- reason
- approvedBy
- createdAt
- updatedAt

Eligibility status:

- PENDING
- APPROVED
- REJECTED
- SUSPENDED

### Subscription

Fields:

- id
- offeringId
- investorId
- walletAddress
- quantity
- unitPrice
- totalAmount
- status
- transactionId
- createdAt
- updatedAt

Subscription status:

- CREATED
- PENDING_SIGNATURE
- SUBMITTED
- CONFIRMED
- FAILED
- CANCELLED

### Holding

An optional indexed application projection of on-chain balances.

Fields:

- id
- walletAddress
- tokenContractId
- balance
- lastVerifiedLedger
- updatedAt

This table is a cache or projection. It must not become an independent authority for equity ownership.

### Order

Fields:

- id
- investorId
- walletAddress
- offeringId
- side
- orderType
- quantity
- remainingQuantity
- limitPrice
- status
- createdAt
- updatedAt
- expiresAt

Order side:

- BUY
- SELL

Order type:

- LIMIT

Order status:

- OPEN
- PARTIALLY_FILLED
- FILLED
- CANCELLED
- REJECTED
- EXPIRED
- SETTLEMENT_PENDING

### Trade

Fields:

- id
- offeringId
- buyOrderId
- sellOrderId
- buyerWallet
- sellerWallet
- quantity
- executionPrice
- totalAmount
- status
- settlementTransactionId
- createdAt
- updatedAt

Trade status:

- MATCHED
- SETTLEMENT_PENDING
- SETTLED
- FAILED

### BlockchainTransaction

Fields:

- id
- userId
- walletAddress
- transactionHash
- network
- contractId
- transactionType
- status
- ledger
- errorCode
- errorMessage
- submittedAt
- confirmedAt
- createdAt
- updatedAt

Transaction status:

- PREPARED
- AWAITING_SIGNATURE
- SUBMITTED
- CONFIRMED
- FAILED
- EXPIRED

### Notification

Fields:

- id
- userId
- type
- title
- message
- isRead
- metadata
- createdAt

### AuditLog

Fields:

- id
- actorId
- action
- entityType
- entityId
- metadata
- createdAt

## 5.3 Important Relationships

```mermaid
erDiagram
    USER ||--o{ WALLET : owns
    USER ||--o{ COMPANY_MEMBER : participates
    COMPANY ||--o{ COMPANY_MEMBER : has
    COMPANY ||--o{ EQUITY_OFFERING : issues
    EQUITY_OFFERING ||--o{ SUBSCRIPTION : receives
    USER ||--o{ SUBSCRIPTION : creates
    USER ||--o{ ORDER : places
    EQUITY_OFFERING ||--o{ ORDER : traded_as
    ORDER ||--o{ TRADE : participates_in
    TRADE ||--o{ BLOCKCHAIN_TRANSACTION : settles_with
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ AUDIT_LOG : performs
```

A trade references one buy order and one sell order. A single order may participate in multiple trades because partial fills are supported.

## 5.4 Financial Data Representation

Financial values must never rely on JavaScript floating-point arithmetic for authoritative calculations.

Recommended representation:

- Share quantities: integer base units where fractional shares are not supported.
- Payment amounts: integer token base units.
- Prices: exact decimal representation or scaled integer representation.
- Percentages: decimal or integer basis-point representation.

Use a documented precision and rounding policy for each asset.

Prisma Decimal or integer-backed representations should be used consistently.

The backend and Soroban contracts must agree on asset precision and quantity scaling.

---

# 6. API ARCHITECTURE

## 6.1 API Conventions

Base path:

`/api/v1`

Use:

- REST conventions.
- JSON request and response bodies.
- Explicit validation.
- Consistent error responses.
- Authentication for protected routes.
- Role-based access controls.
- Pagination for list endpoints.
- Idempotency keys for sensitive financial operations.

## 6.2 Authentication Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Register |
| POST | /auth/login | Login |
| POST | /auth/logout | Logout |
| POST | /auth/refresh | Refresh session |
| POST | /auth/forgot-password | Password recovery |
| GET | /auth/me | Current user |

## 6.3 Wallet Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /wallets/associate | Associate wallet |
| POST | /wallets/verify | Verify wallet ownership |
| GET | /wallets | List user wallets |
| DELETE | /wallets/:id | Remove association |
| GET | /wallets/:id/balances | Retrieve balances |

Wallet association must require a signature-based ownership challenge or another verifiable wallet-ownership mechanism.

## 6.4 Company Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /companies | Discover companies |
| GET | /companies/:slug | Company details |
| POST | /companies | Create company |
| PATCH | /companies/:id | Update company |
| POST | /companies/:id/submit | Submit for review |
| GET | /companies/:id/offerings | Company offerings |
| POST | /companies/:id/approve | Administrative approval |
| POST | /companies/:id/reject | Administrative rejection |

## 6.5 Offering Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /offerings | Discover offerings |
| GET | /offerings/:id | Offering details |
| POST | /offerings | Create offering |
| PATCH | /offerings/:id | Update offering |
| POST | /offerings/:id/submit | Submit offering |
| POST | /offerings/:id/approve | Approve offering |
| POST | /offerings/:id/pause | Pause offering |
| POST | /offerings/:id/close | Close offering |

## 6.6 Subscription Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /offerings/:id/subscriptions | Create subscription |
| GET | /subscriptions | User subscriptions |
| GET | /subscriptions/:id | Subscription details |
| POST | /subscriptions/:id/prepare | Prepare transaction |
| POST | /subscriptions/:id/submit | Record submitted transaction |
| GET | /subscriptions/:id/status | Subscription status |

## 6.7 Portfolio Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /portfolio | Portfolio summary |
| GET | /portfolio/holdings | Equity holdings |
| GET | /portfolio/transactions | Portfolio history |

Portfolio ownership must be reconciled against verified on-chain balances.

## 6.8 Order Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /orders | Create order |
| GET | /orders | User orders |
| GET | /orders/:id | Order details |
| POST | /orders/:id/cancel | Cancel order |
| GET | /markets/:ticker/orderbook | Retrieve order book |
| GET | /markets/:ticker/trades | Recent trades |

## 6.9 Trading Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /trades | User trade history |
| GET | /trades/:id | Trade details |
| POST | /trades/:id/settlement/prepare | Prepare settlement |
| POST | /trades/:id/settlement/submit | Record submitted settlement |
| GET | /trades/:id/settlement/status | Settlement status |

## 6.10 Transaction Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /transactions | Transaction history |
| GET | /transactions/:id | Transaction details |
| GET | /transactions/:id/status | Transaction status |

## 6.11 API Error Structure

All API errors should follow a consistent structure.

Example:

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "Insufficient available balance.",
    "details": {}
  }
}
```

Successful responses should use a consistent envelope or another documented API response convention.

---

# 7. STELLAR AND SOROBAN ARCHITECTURE

## 7.1 Network Configuration

The MVP will use Stellar Testnet.

Configuration must include:

- Network passphrase.
- Stellar RPC endpoint.
- Horizon endpoint where required.
- Contract identifiers.
- Asset identifiers.
- Supported wallet configuration.

RPC and Horizon serve different purposes. Soroban contract interaction and simulation should use the appropriate Stellar RPC interface.

## 7.2 Token Architecture

Equity shares will be represented through custom Soroban token contracts.

The EquityToken contract should implement the relevant SEP-41 token interface.

The payment asset should use a supported Stellar Asset Contract where practical.

If a suitable official testnet stablecoin is unavailable, Equora should issue a clearly labelled demonstration payment asset.

Never present a custom test asset as official USDC.

## 7.3 Contract Architecture

Three logical contract components are proposed.

### EquityToken Contract

Responsibilities:

- Token metadata.
- Share issuance.
- Balance management.
- Authorized minting.
- Transfer authorization.
- Eligibility restrictions.
- Share-class identification.

### Offering Contract

Responsibilities:

- Offering registration.
- Offering parameters.
- Offering status.
- Subscription validation.
- Share allocation.
- Issuance coordination.

### Exchange Contract

Responsibilities:

- Settlement authorization.
- Buyer and seller validation.
- Payment asset validation.
- Share quantity validation.
- Atomic asset transfers.
- Settlement records.

Contract interfaces and deployment boundaries must be finalized before implementation.

A logical contract module does not necessarily need to be a separate deployed contract. Minimize cross-contract calls and complexity where practical.

## 7.4 Contract Permissions

The contracts must distinguish between:

- Contract administrator.
- Authorized issuer.
- Authorized offering manager.
- Eligible investor.
- Authorized settlement operator.

No arbitrary account should be able to mint equity tokens or modify another investor's balance.

Administrative powers should be narrowly scoped and documented.

## 7.5 Token Transfer Restrictions

The EquityToken contract must enforce applicable transfer eligibility.

A transfer must fail if:

- Sender is unauthorized.
- Recipient is ineligible.
- Transfer amount is invalid.
- Balance is insufficient.
- Token contract is paused where applicable.

Eligibility checks must be enforced on-chain, not only through the frontend or backend.

## 7.6 Atomic Settlement

The Exchange contract must perform payment and equity transfers within one atomic Soroban transaction execution.

Conceptual execution:

```text
settle_trade(
    buyer,
    seller,
    equity_token,
    payment_token,
    share_quantity,
    payment_amount
)
```

Validation:

1. Verify settlement authorization.
2. Verify buyer eligibility.
3. Verify seller eligibility.
4. Verify buyer payment balance.
5. Verify seller equity balance.
6. Verify share quantity.
7. Verify payment amount.
8. Transfer equity to buyer.
9. Transfer payment to seller.
10. Record settlement.

If any operation fails, the transaction must not partially complete.

## 7.7 Authorization Model

The backend cannot independently sign transactions on behalf of investors.

For user-controlled transactions:

1. Backend validates the application request.
2. Backend constructs or prepares the required transaction.
3. Transaction is simulated against Stellar RPC.
4. The unsigned or appropriately prepared transaction is returned to the frontend.
5. The wallet signs the transaction.
6. The signed transaction is submitted.
7. Backend tracks its result.
8. Successful ledger execution is verified before finalizing application state.

For transactions requiring authorized platform operations, any platform signer must use a separate, tightly controlled signing mechanism.

Platform secrets must not be exposed to the frontend or committed to source control.

---

# 8. BLOCKCHAIN TRANSACTION LIFECYCLE

## 8.1 Transaction States

A blockchain transaction can move through:

```text
PREPARED
   |
AWAITING_SIGNATURE
   |
SUBMITTED
   |
   +---- CONFIRMED
   |
   +---- FAILED
   |
   +---- EXPIRED
```

The exact state transitions must be validated against the transaction's actual ledger outcome.

## 8.2 Transaction Processing

### Preparation

- Validate the application request.
- Validate the user's authorization.
- Construct the transaction.
- Simulate the transaction.
- Return the prepared transaction for signing.

### Signing

- User signs using their connected wallet.
- Wallet rejection is handled without recording a successful submission.

### Submission

- Submit the signed transaction through the appropriate Stellar interface.
- Record the transaction hash.
- Mark the transaction as submitted.

### Confirmation

- Poll or otherwise monitor the transaction status.
- Retrieve its execution result.
- Verify the successful ledger outcome.
- Update the associated application workflow.

### Failure

- Record failure information.
- Preserve the error details.
- Release or reconcile any reserved application state.
- Allow a safe retry where appropriate.

## 8.3 Idempotency

Sensitive transaction operations must use idempotency protection.

Examples:

- Subscription submission.
- Order creation.
- Settlement initiation.
- Order cancellation.

Repeated requests must not produce duplicate allocations or duplicate settlement attempts.

## 8.4 Reconciliation

A background worker should periodically reconcile:

- Pending transactions.
- Subscription records.
- Token allocations.
- Trade settlement records.
- Order quantities.
- Indexed token balances.

The reconciliation process must identify discrepancies rather than silently overwrite records.

---

# 9. SECONDARY MARKET ARCHITECTURE

## 9.1 Off-Chain Order Book

The MVP will maintain the order book in PostgreSQL.

This avoids unnecessary on-chain complexity and allows the backend to handle order validation and matching.

## 9.2 Matching Engine

The matching engine will use price-time priority.

Buy orders:

- Highest bid first.
- Earlier submission first for equal bids.

Sell orders:

- Lowest ask first.
- Earlier submission first for equal asks.

A buy order can match a sell order when the buyer's limit price is at least the seller's limit price.

The execution price should follow a documented deterministic rule, such as the resting order's price.

## 9.3 Order Reservation

Available balances must account for open orders.

For sell orders:

- Reserve the quantity of shares committed to open sell orders.

For buy orders:

- Reserve the required payment amount.

The application must not allow the same shares or payment balance to be committed to multiple open orders.

For the MVP, implement reservation accounting in the backend and enforce the final balance and authorization checks on-chain.

## 9.4 Concurrency Control

The matching engine must prevent:

- Duplicate matching.
- Double spending.
- Multiple fills exceeding remaining quantity.
- Cancellation racing with settlement.
- Concurrent settlement of the same order quantity.

Use database transactions and appropriate row locking or equivalent concurrency controls.

Each match must create a unique trade record and settlement instruction.

## 9.5 Settlement Finality

An order match does not equal a completed trade.

The state sequence is:

```text
ORDER MATCHED
      |
TRADE CREATED
      |
SETTLEMENT PREPARED
      |
WALLET SIGNATURE
      |
TRANSACTION SUBMITTED
      |
CHAIN VERIFICATION
      |
TRADE SETTLED
```

If settlement fails, the application must retain an auditable failed-trade record and safely release or restore reservations according to the order state.

---

# 10. BACKGROUND PROCESSING

Background processing will handle operations that should not block normal API requests.

Initial worker responsibilities:

- Monitor pending Stellar transactions.
- Reconcile transaction states.
- Update token balance projections.
- Process notifications.
- Expire eligible orders.
- Retry safe, idempotent operations.
- Reconcile unsettled trades.

A lightweight worker process can run as a separate Railway deployment using the same NestJS application packages.

Do not introduce a distributed event-streaming platform for the MVP.

Use a PostgreSQL-backed job or outbox approach with clear retry and failure handling.

---

# 11. SECURITY ARCHITECTURE

## 11.1 Authentication

- Secure password hashing.
- Protected routes.
- Token or session expiration.
- Refresh-token rotation where applicable.
- Secure cookie settings where cookie-based sessions are selected.

## 11.2 Authorization

- Role-based access control.
- Company ownership checks.
- Issuer permissions.
- Investor eligibility checks.
- Administrative permission checks.

Authorization must be enforced on the backend even when the frontend hides restricted controls.

## 11.3 Wallet Security

- Never request private keys.
- Never store private keys.
- Verify wallet ownership through signatures.
- Validate transaction intent.
- Display relevant transaction details before signing.
- Handle rejected signing requests.
- Do not trust public-key claims without verification.

## 11.4 API Security

- Input validation.
- Rate limiting.
- CORS restrictions.
- Authentication guards.
- Authorization guards.
- Secure error handling.
- Request logging.
- Protection against replay and duplicate requests.

## 11.5 Smart Contract Security

- Restrict minting authority.
- Validate transfer permissions.
- Validate settlement inputs.
- Prevent unauthorized contract administration.
- Test insufficient-balance cases.
- Test failed atomic execution.
- Test invalid investor eligibility.
- Test repeated settlement attempts.

## 11.6 Sensitive Data

Company and investor personal information must remain off-chain unless there is a clear, necessary reason to expose a specific public value.

Never store personal information, credentials or sensitive identity documents directly in contract storage.

---

# 12. DEPLOYMENT ARCHITECTURE

## 12.1 Deployment Overview

```mermaid
flowchart TD
    USER[Users]
    VERCEL[Vercel - Next.js]
    RAILWAY[Railway - NestJS API]
    WORKER[Railway - Background Worker]
    DB[(Railway PostgreSQL)]
    STELLAR[Stellar Testnet RPC]
    CONTRACTS[Soroban Contracts]

    USER --> VERCEL
    VERCEL --> RAILWAY
    RAILWAY --> DB
    RAILWAY --> STELLAR
    WORKER --> DB
    WORKER --> STELLAR
    STELLAR --> CONTRACTS
```

## 12.2 Vercel

Responsibilities:

- Host Next.js application.
- Serve frontend assets.
- Provide production frontend environment.
- Support preview deployments.
- Connect to the Railway API.

## 12.3 Railway

Deploy:

- NestJS API.
- Background worker.
- PostgreSQL database.

The API and worker should share application packages but operate as separate processes.

## 12.4 Environment Variables

Frontend variables:

- NEXT_PUBLIC_API_URL
- NEXT_PUBLIC_STELLAR_NETWORK
- NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE
- NEXT_PUBLIC_SUPPORTED_WALLETS

Backend variables:

- DATABASE_URL
- AUTH_SECRET
- STELLAR_NETWORK
- STELLAR_NETWORK_PASSPHRASE
- STELLAR_RPC_URL
- HORIZON_URL
- EQUITY_TOKEN_CONTRACT_ID
- OFFERING_CONTRACT_ID
- EXCHANGE_CONTRACT_ID
- PAYMENT_ASSET_ID
- PLATFORM_SIGNER_SECRET, only if a server-authorized operation requires it

Private credentials must remain in secure server-side environment storage.

Public frontend variables must never contain secrets.

## 12.5 Database Migrations

Use Prisma migrations.

Migrations must be applied deliberately during deployment.

Do not assume that deploying the application automatically makes an incompatible database migration safe.

---

# 13. OBSERVABILITY AND ERROR HANDLING

The application must provide visibility into:

- API errors.
- Database errors.
- Authentication failures.
- Wallet connection errors.
- Contract simulation failures.
- Transaction submission failures.
- Settlement failures.
- Matching errors.
- Background worker failures.

Use structured logs.

Each financial operation should have a correlation identifier linking:

- User request.
- Application record.
- Order or subscription.
- Blockchain transaction.
- Settlement result.

Avoid logging private information, authentication secrets or private keys.

---

# 14. TESTING ARCHITECTURE

## 14.1 Frontend

- Component tests.
- Form tests.
- State management tests.
- API integration tests.
- Wallet integration tests.
- End-to-end browser tests.

## 14.2 Backend

- Unit tests.
- Module integration tests.
- Database tests.
- Authorization tests.
- Order matching tests.
- Transaction lifecycle tests.
- Reconciliation tests.

## 14.3 Smart Contracts

- Contract unit tests.
- Authorization tests.
- Token issuance tests.
- Balance tests.
- Transfer restriction tests.
- Offering tests.
- Subscription tests.
- Settlement tests.
- Atomic failure tests.

## 14.4 Integration

The complete investor and issuer journeys must be tested using Stellar Testnet and multiple demo wallets.

A successful test must verify both application state and the corresponding blockchain result.

---

# 15. ARCHITECTURAL CONSTRAINTS

1. Use a modular monolith for the NestJS backend.
2. Use PostgreSQL as the application database.
3. Use RTK Query for server-state management.
4. Use Redux Toolkit for shared client-side state.
5. Use `@creit.tech/stellar-wallets-kit` for wallet connectivity.
6. Use Soroban for programmable equity-token and settlement logic.
7. Use an off-chain order book for the MVP.
8. Use on-chain settlement for completed trades.
9. Never treat an unconfirmed transaction as successful.
10. Never treat the database holding projection as authoritative ownership.
11. Never expose private keys.
12. Do not store sensitive personal data on-chain.
13. Do not introduce microservices without a demonstrated need.
14. Do not use floating-point arithmetic for authoritative financial calculations.
15. Keep all hackathon assets and transactions clearly labelled as simulated.

---

# 16. ARCHITECTURAL DECISIONS REQUIRING FINAL VALIDATION

The following decisions must be confirmed during implementation planning.

| Area | Current direction | Validation required |
|---|---|---|
| Equity token | Custom Soroban SEP-41 implementation | Interface and transfer restriction design |
| Payment asset | Stellar Asset Contract | Testnet asset availability and precision |
| Contract boundaries | Three logical contracts | Cross-contract call and deployment design |
| Wallet signing | Wallets Kit | Installed version and signing workflow |
| Transaction monitoring | Stellar RPC and worker | Confirmation and reconciliation behavior |
| Order reservation | PostgreSQL accounting | Concurrency and balance consistency |
| API authentication | Secure session or token model | Final cookie/token strategy |
| Background jobs | PostgreSQL-backed worker | Retry and outbox implementation |

These are explicit validation tasks, not assumptions that should be silently treated as completed.

---

# 17. DEFINITION OF ARCHITECTURAL COMPLETION

The architecture is correctly implemented when:

- The frontend communicates with the NestJS API.
- The backend communicates with PostgreSQL.
- Wallets connect and sign user-authorized transactions.
- Soroban contracts issue and manage demo equity tokens.
- Offering subscriptions are validated.
- The backend maintains a consistent order book.
- Compatible orders can be matched safely.
- Soroban settles shares and payment atomically.
- Blockchain outcomes are verified.
- Application state is reconciled with on-chain results.
- The application can be deployed through Vercel and Railway.

The architecture must remain understandable, testable and maintainable throughout the four development milestones.

**Equora — Own a piece of what comes next.**