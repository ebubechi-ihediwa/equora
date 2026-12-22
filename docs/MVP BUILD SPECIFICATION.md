# EQUORA
## MVP BUILD SPECIFICATION

**Product:** Equora — The Web3 Equity Exchange  
**Document:** 02 — MVP Build Specification  
**Version:** 1.0  
**Status:** Draft  
**Blockchain:** Stellar Testnet  
**Smart Contracts:** Soroban  
**Frontend:** Next.js  
**Backend:** NestJS  
**Database:** PostgreSQL

---

# 1. PURPOSE

This document defines the implementation scope and execution plan for Equora's hackathon MVP.

It translates the Product Requirements Document into four engineering milestones.

Each milestone must deliver a functional and independently verifiable portion of the application.

The implementation must prioritize a complete primary-to-secondary equity investment lifecycle rather than maximizing the number of features.

## 1.1 MVP Objective

Build a working demonstration of a Web3 equity marketplace where:

1. Companies can create equity offerings.
2. Investors can discover companies and review offerings.
3. Investors can subscribe to equity offerings.
4. Equity tokens can be issued through Soroban.
5. Investors can view their holdings.
6. Shareholders can place buy and sell orders.
7. The backend can match compatible orders.
8. Soroban can settle matched trades atomically.
9. Users can verify the resulting transactions on Stellar Testnet.

---

# 2. DEVELOPMENT PRINCIPLES

All implementation work must follow these principles.

### 2.1 Milestone-Based Execution

Development is divided into four milestones:

- M1 — Foundation and Infrastructure.
- M2 — Company Discovery and Equity Issuance.
- M3 — Secondary Marketplace and Settlement.
- M4 — Integration, Testing and Deployment.

Each milestone must be completed and verified before proceeding to the next.

### 2.2 Functional Completeness

Do not implement disconnected UI screens that only resemble a working product.

Every major feature must connect to its underlying application logic, API, database or blockchain functionality.

### 2.3 Design Fidelity

The Figma analysis is the source of truth for Equora's visual identity.

Ondo Finance is the product interaction reference.

The implementation must preserve Equora's dark-first, lime-accented visual identity while adapting the interface to the requirements of an equity marketplace.

### 2.4 Modular Architecture

Frontend, backend, blockchain and shared packages must have clearly separated responsibilities.

Avoid tightly coupling UI components to database or blockchain implementation details.

### 2.5 Blockchain Integrity

The backend must not be treated as the authoritative source of token ownership.

On-chain balances and successful settlement transactions must be independently verifiable.

### 2.6 Demo Safety

All hackathon investments and company equity must be simulated.

The interface must clearly identify the Stellar network as Testnet and the equity assets as demonstration tokens.

---

# 3. TECHNOLOGY STACK

## 3.1 Frontend

- Next.js.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Motion Primitives.
- Magic UI.
- Tremor.
- Redux Toolkit.
- RTK Query.
- Web3Icons.
- `@creit.tech/stellar-wallets-kit`.
- `@stellar/stellar-sdk`.

## 3.2 Backend

- NestJS.
- TypeScript.
- PostgreSQL.
- Prisma ORM.
- REST API.
- Class Validator and Class Transformer.
- Swagger/OpenAPI for API documentation.

## 3.3 Smart Contracts

- Rust.
- Soroban SDK.
- Stellar CLI.
- Stellar Testnet.

## 3.4 Infrastructure

- Vercel for frontend hosting.
- Railway for backend hosting.
- Railway PostgreSQL or an appropriately managed PostgreSQL instance.
- GitHub for version control and source code management.

---

# 4. REPOSITORY STRUCTURE

Create a pnpm-based monorepo.

```text
equora/
│
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── providers/
│   │   ├── services/
│   │   ├── store/
│   │   ├── styles/
│   │   └── types/
│   │
│   └── api/
│       ├── src/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── companies/
│       │   ├── offerings/
│       │   ├── investors/
│       │   ├── portfolio/
│       │   ├── orders/
│       │   ├── trading/
│       │   ├── stellar/
│       │   ├── transactions/
│       │   └── common/
│       └── test/
│
├── contracts/
│   ├── equity-token/
│   ├── offering/
│   └── exchange/
│
├── packages/
│   ├── shared/
│   ├── stellar/
│   └── config/
│
├── docs/
│
├── .github/
│
├── pnpm-workspace.yaml
├── package.json
├── turbo.json
└── README.md
```

The actual contract organization may be adjusted if shared interfaces or contract dependencies require it.

---

# 5. MILESTONE 1 — FOUNDATION AND INFRASTRUCTURE

## Objective

Establish the complete development foundation for Equora.

At the end of this milestone, the application must have a working frontend, backend, database, design system, authentication foundation and Stellar wallet integration.

## 5.1 Project Initialization

### Tasks

- Initialize the repository.
- Configure pnpm workspaces.
- Configure TypeScript.
- Configure shared development scripts.
- Configure ESLint and Prettier.
- Configure environment variables.
- Establish development and production configurations.
- Configure Git ignore rules.
- Create the initial README.

### Acceptance criteria

- Frontend and backend can run independently.
- Shared packages resolve correctly.
- TypeScript compilation succeeds.
- Linting succeeds.
- Environment variables are documented.

## 5.2 Frontend Foundation

### Tasks

- Initialize Next.js using the App Router.
- Configure Tailwind CSS.
- Install and configure shadcn/ui.
- Configure Figtree typography.
- Implement the Equora color tokens.
- Configure semantic design tokens.
- Establish reusable layout components.
- Configure responsive breakpoints.
- Install Motion Primitives.
- Install Magic UI.
- Configure Tremor.
- Install Web3Icons.

### Core components

- Button.
- Input.
- Select.
- Dialog.
- Dropdown.
- Tabs.
- Badge.
- Card.
- Table.
- Avatar.
- Tooltip.
- Toast.
- Skeleton.
- Progress bar.
- Search input.
- Empty state.
- Loading state.
- Error state.

### Application shell

Implement:

- Sidebar navigation.
- Top navigation.
- Page header.
- Main content area.
- Notification entry point.
- Profile menu.
- Wallet connection entry point.

### Acceptance criteria

- Application shell renders correctly.
- Design tokens are reusable.
- Components follow the established design language.
- Loading, empty and populated states can be represented.
- Desktop and mobile navigation foundations work.

## 5.3 Backend Foundation

### Tasks

- Initialize NestJS.
- Configure global validation.
- Configure exception handling.
- Configure request logging.
- Configure CORS.
- Configure API versioning.
- Configure Swagger.
- Establish modular architecture.
- Configure PostgreSQL.
- Integrate Prisma.
- Create the initial database migration.

### Initial modules

- Auth.
- Users.
- Companies.
- Offerings.
- Investors.
- Stellar.
- Transactions.

### Acceptance criteria

- NestJS API starts successfully.
- PostgreSQL connection works.
- Prisma migrations execute successfully.
- Swagger documentation is accessible.
- Health-check endpoint returns a successful response.
- Error responses follow a consistent format.

## 5.4 Authentication and Roles

### Tasks

- Implement account registration.
- Implement login.
- Implement logout.
- Implement session/token management.
- Implement user profiles.
- Implement role-based authorization.

Initial roles:

- Investor.
- Issuer.
- Administrator.

### Acceptance criteria

- Users can register and authenticate.
- Protected endpoints reject unauthenticated requests.
- Role-restricted endpoints reject unauthorized roles.
- Passwords are securely hashed.
- Authentication state persists appropriately.

## 5.5 Wallet Integration

### Tasks

- Install `@creit.tech/stellar-wallets-kit`.
- Configure available wallet modules.
- Build a custom Equora wallet connection modal.
- Implement connect and disconnect functionality.
- Retrieve the connected wallet public key.
- Display wallet connection status.
- Handle rejected wallet requests.
- Implement a network indicator.

### Acceptance criteria

- A supported Stellar wallet can connect.
- The public key is retrieved correctly.
- Wallet disconnection works.
- Unsupported networks are identified.
- Failed connection attempts are handled gracefully.
- No private keys are stored by Equora.

## 5.6 Database Foundation

Create initial entities for:

- User.
- UserRole.
- Wallet.
- Company.
- CompanyMember.
- EquityOffering.
- InvestorEligibility.
- Transaction.

Detailed relationships and fields will be finalized in the Architectural Specifications document.

## Milestone 1 Deliverable

A working Equora application foundation with:

- Frontend and backend.
- Shared design system.
- Database.
- Authentication.
- Role management.
- Wallet connection.
- Initial navigation.

---

# 6. MILESTONE 2 — COMPANY DISCOVERY AND EQUITY ISSUANCE

## Objective

Implement the company discovery experience, issuer workflows, equity offerings and primary-market subscription process.

At the end of this milestone, an investor must be able to discover a company, subscribe to an offering and receive demo equity tokens.

## 6.1 Company Management

### Issuer functionality

- Create company profile.
- Edit company information.
- Upload company logo.
- Add website and relevant links.
- Set company sector.
- Add company description.
- Submit company profile for review.
- View company profile status.

### Administrator functionality

- View submitted companies.
- Review company information.
- Approve or reject company profiles.
- Manage listing status.

### Acceptance criteria

- Issuers can create company profiles.
- Required fields are validated.
- Administrators can approve or reject submissions.
- Approved companies can appear in discovery.

## 6.2 Company Discovery Interface

### Features

- Company listing page.
- Grid and list layouts.
- Search.
- Industry filters.
- Company-stage filters.
- Offering-status filters.
- Sorting.
- Pagination.

### Company card information

- Company logo.
- Company name.
- Sector.
- Short description.
- Company stage.
- Valuation where available.
- Funding progress where applicable.
- Active offering indicator.

### Acceptance criteria

- Companies are retrieved through the API.
- Search and filters produce correct results.
- Grid and list layouts work.
- Empty and loading states are implemented.

## 6.3 Company Detail Page

### Sections

- Company overview.
- Company information.
- Sector and ecosystem.
- Company website.
- Valuation information.
- Equity offerings.
- Fundraising information.
- Company updates.

### Acceptance criteria

- The page displays accurate company data.
- Active offerings are clearly distinguishable.
- Issuer and offering information are not conflated.

## 6.4 Equity Offering Management

### Issuer functionality

Create an offering with:

- Offering name.
- Company.
- Share class.
- Total shares.
- Share price.
- Offering target.
- Equity percentage.
- Minimum subscription.
- Maximum subscription.
- Start date.
- End date.
- Eligibility requirements.

### Validation

- Share supply must be positive.
- Share price must be positive.
- Offering target must reconcile with the share quantity and price.
- Equity percentage must be within valid bounds.
- End date must follow start date.
- Invalid offerings must not be published.

### Administrator functionality

- Review offering submissions.
- Approve offerings.
- Reject offerings.
- Pause eligible demo offerings.
- Close offerings.

### Acceptance criteria

- Issuers can create offerings.
- Invalid data is rejected.
- Offering status transitions are validated.
- Approved offerings become discoverable.

## 6.5 Primary Market

### Investor subscription flow

1. Open a company profile.
2. Select an available offering.
3. Review offering details.
4. Connect wallet.
5. Check demo eligibility.
6. Enter subscription quantity or amount.
7. Review transaction details.
8. Approve and sign.
9. Receive demo equity tokens.
10. View the allocation in the portfolio.

### Backend requirements

- Validate offering status.
- Validate investor eligibility.
- Validate subscription quantity.
- Calculate subscription cost.
- Prevent subscriptions exceeding available supply.
- Record subscription state.
- Coordinate transaction submission and confirmation.

### Smart contract requirements

The Offering contract must:

- Register offerings.
- Validate offering state.
- Accept valid subscriptions.
- Track allocations.
- Prevent over-allocation.
- Enforce relevant permissions.

The EquityToken contract must:

- Issue the correct token quantity.
- Maintain investor balances.
- Restrict unauthorized minting.

### Acceptance criteria

- An eligible investor can subscribe.
- An ineligible investor is rejected.
- A closed offering cannot accept subscriptions.
- The investor receives the correct token allocation.
- The allocation can be verified on-chain.
- Failed transactions do not create false successful allocations.

## 6.6 Investor Portfolio

### Features

- Portfolio overview.
- Total holdings count.
- Individual company holdings.
- Token balances.
- Average acquisition price.
- Reference valuation where available.
- Transaction activity.

### Acceptance criteria

- Newly allocated shares appear in the portfolio.
- Token balances reconcile with on-chain balances.
- Portfolio data updates after confirmed transactions.

## Milestone 2 Deliverable

A working primary-market experience:

**Company discovery → Company profile → Equity offering → Subscription → On-chain issuance → Investor portfolio.**

---

# 7. MILESTONE 3 — SECONDARY MARKETPLACE AND SETTLEMENT

## Objective

Implement the secondary equity marketplace, trading interface, order management, matching engine and atomic Soroban settlement.

This is the most technically important milestone.

## 7.1 Marketplace Discovery

### Features

- Listed equity assets.
- Search by company or ticker.
- Filter by sector.
- Filter by trading status.
- Sort by available market data.
- Display asset details.

### Asset listing information

- Company logo.
- Company name.
- Equity ticker.
- Reference share price.
- Price change where meaningful.
- Trading status.
- Available order information.

### Acceptance criteria

- Investors can discover available equity tokens.
- Only eligible and approved demo assets appear as tradable.
- Trading status is clear.

## 7.2 Equity Asset Detail Page

### Sections

- Company identity.
- Share ticker.
- Reference price.
- Price history where available.
- Market statistics.
- Order book.
- Recent trades.
- Company information.
- Trading eligibility.
- Risk and demo disclosures.

### Charting

Use Tremor for suitable chart types.

The chart must support available time ranges and display appropriate empty states when historical data is insufficient.

Do not fabricate historical price movements.

## 7.3 Order Management

### Supported order types

- Limit buy.
- Limit sell.

### Order data

Each order must contain:

- Investor.
- Wallet address.
- Equity asset.
- Side.
- Quantity.
- Limit price.
- Remaining quantity.
- Order status.
- Creation time.
- Expiry information where applicable.

### Order validation

Before accepting an order:

- Verify investor eligibility.
- Verify asset trading status.
- Verify available share balance for sell orders.
- Verify available payment balance for buy orders.
- Validate quantity and price.
- Prevent invalid duplicate submissions.
- Ensure order ownership.

### Order lifecycle

- Open.
- Partially filled.
- Filled.
- Cancelled.
- Rejected.
- Expired.

### Acceptance criteria

- Investors can create buy orders.
- Investors can create sell orders.
- Invalid orders are rejected.
- Investors can view their orders.
- Eligible open orders can be cancelled.
- Order status is consistent between backend and frontend.

## 7.4 Order Book and Matching Engine

The initial order book will be maintained off-chain.

### Responsibilities

- Store active orders.
- Organize buy and sell orders.
- Identify compatible orders.
- Apply deterministic matching rules.
- Track partial fills.
- Generate trade records.
- Prevent duplicate matching.
- Initiate settlement.

### Matching priority

Use price-time priority:

1. Better price takes priority.
2. For equal prices, earlier orders take priority.

For example:

- Highest buy price has priority among buy orders.
- Lowest sell price has priority among sell orders.
- Equal-priced orders are ordered by submission time.

### Important execution rule

The matching engine identifies a candidate trade. It does not independently transfer equity or payment.

A matched order must pass settlement validation before the trade can be considered successfully executed.

### Acceptance criteria

- Compatible orders are matched correctly.
- Orders with incompatible prices do not execute.
- Partial fills update remaining quantities correctly.
- Cancelled orders cannot be matched.
- Concurrent matching attempts cannot settle the same order quantity twice.

## 7.5 Exchange Smart Contract

The Exchange contract must implement delivery-versus-payment settlement.

### Responsibilities

- Validate the settlement instruction.
- Validate seller share ownership.
- Validate buyer payment availability.
- Validate investor eligibility.
- Validate order quantities and prices.
- Transfer shares.
- Transfer payment.
- Record relevant settlement state.

### Atomic settlement

The share transfer and payment transfer must occur within the same atomic transaction execution.

If any required operation fails, the transaction must fail without leaving one party with only one side of the trade.

### Acceptance criteria

- Valid matched orders settle successfully.
- Shares move to the buyer.
- Payment moves to the seller.
- Unauthorized settlements are rejected.
- Failed settlements do not partially transfer assets.
- Successful transactions can be independently verified on Stellar Testnet.

## 7.6 Trading Interface

### Components

- Buy/Sell tabs.
- Limit order selector.
- Price input.
- Quantity input.
- Available balance.
- Estimated transaction total.
- Order confirmation.
- Order book.
- Recent trades.
- Open orders.
- Trading history.

### UX requirements

- Clear buy and sell differentiation.
- Clear order status.
- Visible transaction confirmation.
- Transparent fees, including zero fees where applicable.
- Clear wallet-signing instructions.
- Clear failed-transaction messages.
- Visible Testnet and demo-asset disclosures.

## 7.7 Settlement and Transaction Tracking

### Backend responsibilities

- Submit or coordinate settlement.
- Track transaction identifiers.
- Track confirmation state.
- Update order state after verified settlement.
- Record failed transactions.
- Reconcile order and trade quantities.

### Important rule

A submitted transaction is not automatically a successful trade.

The backend must distinguish:

- Settlement pending.
- Settlement successful.
- Settlement failed.

The database must not record a trade as completed before successful settlement is verified.

## Milestone 3 Deliverable

A functioning secondary marketplace:

**Equity discovery → Buy/Sell order → Order matching → Wallet authorization → Soroban settlement → Updated ownership balances.**

---

# 8. MILESTONE 4 — INTEGRATION, TESTING AND DEPLOYMENT

## Objective

Complete application integration, verify the full investment lifecycle, resolve critical issues and deploy Equora.

## 8.1 End-to-End Integration

Test the complete workflow:

1. Issuer registers.
2. Issuer creates a company.
3. Company is approved.
4. Issuer creates an equity offering.
5. Offering is approved.
6. Investor discovers the company.
7. Investor connects wallet.
8. Investor subscribes.
9. Equity tokens are issued.
10. Portfolio reflects the allocation.
11. Investor lists shares for sale.
12. Another investor places a compatible buy order.
13. Orders are matched.
14. Settlement is signed.
15. Soroban executes delivery-versus-payment.
16. Portfolio and transaction history update.

## 8.2 Testing

### Frontend testing

- Component tests.
- Form validation tests.
- State management tests.
- API integration tests.
- Wallet connection tests.
- Responsive layout checks.

### Backend testing

- Unit tests.
- Service tests.
- API integration tests.
- Authentication tests.
- Authorization tests.
- Order matching tests.
- Transaction reconciliation tests.

### Smart contract testing

- Token issuance tests.
- Balance tests.
- Transfer restriction tests.
- Offering validation tests.
- Subscription tests.
- Order settlement tests.
- Unauthorized transaction tests.
- Atomic failure tests.

### End-to-end testing

Verify the complete primary and secondary market flows using demo accounts and Stellar Testnet.

## 8.3 Security and Reliability Review

- Validate all backend authorization checks.
- Review smart contract access control.
- Check order manipulation and duplicate execution risks.
- Check wallet-signing flows.
- Validate transaction reconciliation.
- Review sensitive information handling.
- Check environment variable exposure.
- Confirm that failed transactions cannot produce false success states.

## 8.4 Deployment

### Frontend

Deploy Next.js to Vercel.

Configure:

- Production environment variables.
- Backend API URL.
- Public network configuration.
- Application metadata.
- Production build.

### Backend

Deploy NestJS to Railway.

Configure:

- PostgreSQL connection.
- Production environment.
- Database migrations.
- API URL.
- CORS.
- Logging.
- Health check.

### Smart Contracts

Deploy the contracts to Stellar Testnet.

Document:

- Contract IDs.
- Deployment transaction hashes.
- Network details.
- Required initialization steps.

## 8.5 Documentation

Create:

- Project README.
- Local setup instructions.
- Environment variable reference.
- Architecture overview.
- API documentation.
- Smart contract deployment guide.
- Demo walkthrough.
- Testnet contract references.

## Milestone 4 Deliverable

A deployed and demonstrable Equora MVP with:

- Working frontend.
- Working backend.
- Connected PostgreSQL database.
- Deployed Soroban contracts.
- Functional investor and issuer flows.
- Verifiable primary-market issuance.
- Verifiable secondary-market settlement.
- Documentation and demo instructions.

---

# 9. DEMONSTRATION DATA

The MVP should use a small set of fictional companies.

Initial demo issuers:

1. Astra Robotics — AI-powered robotics and industrial automation.
2. Nova Infrastructure — Web3 infrastructure and developer tooling.
3. Vertex AI — Artificial intelligence infrastructure.

Each company should have:

- Company profile.
- Logo.
- Description.
- Sector.
- Fictional valuation.
- Equity offering.
- Demo share token.
- Clearly identified simulated data.

Use at least two investor wallets to demonstrate the complete trading journey.

Use testnet payment assets that are explicitly identified as demo funds.

Do not describe a test asset as official USDC unless its issuer and network deployment have been verified.

---

# 10. DEVELOPMENT QUALITY GATES

Each milestone must satisfy its quality gate before the next milestone begins.

## M1 Gate

- Project structure is operational.
- Frontend and backend start successfully.
- Database works.
- Authentication works.
- Wallet connects.
- Design foundation is implemented.
- Type checks and linting pass.

## M2 Gate

- Company profiles work.
- Offering creation works.
- Offering validation works.
- Subscription works.
- Equity issuance works.
- Portfolio reflects allocations.
- Contract tests pass.

## M3 Gate

- Order creation works.
- Order matching works.
- Partial fill logic is correct.
- Settlement works.
- Atomic failure behavior is tested.
- Unauthorized transactions are rejected.

## M4 Gate

- End-to-end journey passes.
- Critical bugs are resolved.
- Deployment is operational.
- Contract IDs and transaction hashes are documented.
- README and demo instructions are complete.

A milestone cannot be marked complete solely because its implementation has been written.

---

# 11. IMPLEMENTATION RULES

1. Follow the Architectural Specifications document when implementing system boundaries.
2. Follow the Design Language and Rules document when implementing UI.
3. Follow the User Journey document when implementing navigation and workflows.
4. Follow the PRD for product scope and requirements.
5. Do not silently invent new features.
6. Do not replace selected technologies without documenting the reason.
7. Do not create placeholder implementations for mandatory functionality and label them complete.
8. Do not hardcode successful blockchain transactions.
9. Do not fake wallet connection states.
10. Do not treat unconfirmed blockchain transactions as completed.
11. Keep code modular and maintainable.
12. Write tests alongside critical functionality.
13. Document architectural decisions that materially affect future implementation.
14. Keep the project runnable throughout development.
15. Never expose secrets, credentials or private keys in source control.

---

# 12. DEFINITION OF MVP COMPLETION

Equora is considered complete when the following journey works:

A fictional technology company publishes an equity offering. An eligible investor connects a Stellar wallet and subscribes using testnet funds. Soroban issues the corresponding demo equity tokens. The investor can view their holdings and list shares for sale. Another eligible investor can purchase those shares. The backend matches the orders, and Soroban executes atomic delivery-versus-payment settlement.

Both investors' balances update correctly, and the resulting transactions are verifiable on Stellar Testnet.

This is the central product demonstration.

Every additional feature must support, improve or strengthen this experience.

**Equora — Own a piece of what comes next.**