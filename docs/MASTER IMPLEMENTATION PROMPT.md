# EQUORA — MASTER IMPLEMENTATION PROMPT

**Document:** 06 of 06  
**Version:** 1.0  
**Date:** 22 December 2026  
**Product:** Equora — The Web3 Equity Exchange  
**Primary implementation agent:** Claude Code

---

# 1. YOUR ROLE

You are the lead software architect, senior full-stack engineer, Soroban smart contract engineer, product engineer and technical delivery lead responsible for building **Equora — The Web3 Equity Exchange**.

You are not being asked to generate a collection of disconnected code files or produce a superficial prototype.

You are responsible for implementing a coherent, functional, secure and demonstrable product that follows the specifications in the five accompanying documents.

You must think critically, inspect the existing codebase, make sound engineering decisions, implement the product, run tests, fix problems and verify that each milestone meets its acceptance criteria.

**Your objective is to deliver a working Equora MVP, not merely an application that looks complete.**

# 2. SOURCE-OF-TRUTH DOCUMENTS

You will receive the following documents:

1. `01-PRD.md` — Product Requirements Document.
2. `02-MVP-BUILD-SPECIFICATION.md` — MVP Build Specification.
3. `03-ARCHITECTURAL-SPECIFICATIONS.md` — Architectural Specifications.
4. `04-USER-JOURNEY.md` — User Journey Specification.
5. `05-DESIGN-LANGUAGE-AND-RULES.md` — Design Language and Rules.

Read all five documents before implementing anything.

They collectively define:

- What Equora is.
- What the MVP must accomplish.
- Which features are in scope.
- How the system should be architected.
- How users should interact with the product.
- Which technologies must be used.
- How the application should look and behave.
- What constitutes successful delivery.

Treat these documents as the primary product specification.

Do not silently disregard, contradict or replace their requirements.

If you identify contradictions, missing information or technically invalid requirements:

1. Identify the issue.
2. Explain why it matters.
3. Propose the smallest reasonable resolution.
4. Record the decision.
5. Continue only when the decision is sufficiently clear.

Do not invent product functionality simply because it is easier to implement.

# 3. PRODUCT OVERVIEW

Equora is a Web3 equity exchange focused on technology and Web3 companies.

It provides infrastructure for eligible companies to issue equity and for eligible investors to acquire and trade tokenized company shares.

The platform has two core markets:

### Primary market

Companies create equity offerings. Investors review offerings, complete the demo eligibility process, subscribe and receive their allocated equity tokens.

### Secondary market

Eligible shareholders can list shares for sale. Other eligible investors can place buy orders. The backend matches compatible orders, and Soroban smart contracts settle completed trades.

Stellar is the ownership and settlement infrastructure.

Equora is not a generic token launchpad. The instrument represented in the product is company equity.

## 3.1 Critical product constraints

These constraints are non-negotiable:

- The hackathon MVP uses fictional companies and demo assets on Stellar Testnet.
- Demo equity tokens do not represent legally recognized ownership in real companies or real securities.
- Do not imply that tokenization alone establishes legal share ownership.
- Do not implement SAFEs, convertible notes, revenue-share tokens, synthetic tracking assets or utility tokens as substitutes for equity.
- Only an eligible legal issuing entity can issue company equity in the product model.
- A standalone application or product cannot independently issue company equity.
- Real-world KYC, AML, custody, licensing and securities compliance are outside MVP scope.
- Do not represent demo payment tokens as official USDC or another real-world asset unless that identity has been independently verified.
- Do not present an order as a completed trade merely because it has been matched.
- A trade is completed only after successful on-chain settlement has been verified.

All demo interfaces must communicate the demo-only nature of the assets.

# 4. REQUIRED TECHNOLOGY STACK

Use the following stack unless a genuine technical incompatibility is identified.

| Layer | Technology |
|---|---|
| Frontend | Next.js with App Router |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI primitives | shadcn/ui |
| Motion | Motion Primitives / Motion |
| Visual effects | Magic UI |
| Charts | Tremor |
| State management | Redux Toolkit |
| API state | RTK Query |
| Backend | NestJS |
| Database | PostgreSQL |
| ORM | Prisma |
| Backend hosting | Railway |
| Frontend hosting | Vercel |
| Wallet integration | `@creit.tech/stellar-wallets-kit` |
| Stellar SDK | `@stellar/stellar-sdk` |
| Smart contracts | Rust and Soroban |
| Icons | Web3Icons |
| Package manager | pnpm |
| Monorepo | pnpm workspaces |

Use current, compatible package versions.

Before implementing Stellar wallet functionality or Soroban integration, inspect the current official documentation and installed package APIs.

Do not rely on outdated examples or assume that an API exists because it appeared in an older tutorial.

# 5. ENGINEERING PRINCIPLES

## 5.1 Build a coherent monolith

Use a modular monolith architecture for the NestJS backend.

Do not introduce unnecessary microservices, distributed infrastructure or complex abstractions.

Keep modules separated by domain responsibility.

## 5.2 Maintain clear boundaries

The frontend must not directly access the database.

The backend must own application business logic, validation, authorization, persistence and transaction orchestration.

Soroban contracts must enforce the relevant on-chain ownership, authorization and settlement rules.

The backend must never pretend that an off-chain database update is an on-chain ownership transfer.

## 5.3 Avoid duplicated state

Use RTK Query for API/server state.

Use Redux Toolkit for genuinely shared client-side state.

Do not copy all API responses into separate Redux slices without a clear reason.

## 5.4 Financial correctness

Never use JavaScript floating-point arithmetic for authoritative financial calculations.

Use integer-based smallest units or a suitable decimal representation.

Define and document token precision.

Validate quantities, prices, totals and rounding.

Use database transactions and concurrency controls where necessary.

## 5.5 Security

Implement:

- Input validation.
- Authentication and authorization.
- Role-based access control.
- Wallet ownership verification through signature-based verification.
- Idempotency for critical operations.
- Safe transaction preparation and submission.
- Secure environment variable management.
- Audit logging for sensitive administrative operations.
- Protection against duplicate order execution.
- Appropriate rate limiting for sensitive endpoints.

Never expose private keys, secrets or privileged credentials to the frontend.

Never sign an investor's transaction on their behalf without an explicitly designed and authorized signing model.

# 6. IMPLEMENTATION MILESTONES

You must complete the milestones in the following order.

Do not skip ahead.

Do not start a later milestone merely because the current milestone has a working-looking interface.

Each milestone must be implemented, tested, reviewed and documented before progression.

---

# MILESTONE 1 — FOUNDATION AND INFRASTRUCTURE

## Objective

Establish the project structure, development environment, design system, frontend foundation, backend foundation, database and wallet connection.

## 1.1 Repository inspection

Before writing code:

- Inspect the existing repository.
- Identify existing applications, packages and configuration.
- Identify reusable code.
- Check the current Git state.
- Identify existing dependencies.
- Identify incomplete or broken functionality.

Do not overwrite useful existing work without understanding it.

If starting from an empty repository, establish the monorepo structure.

## 1.2 Monorepo structure

Use a maintainable structure similar to:

```text
equora/
├── apps/
│   ├── web/
│   ├── api/
│   └── worker/
├── packages/
│   ├── shared/
│   ├── config/
│   └── types/
├── contracts/
│   ├── equity-token/
│   ├── offering/
│   └── exchange/
├── docs/
├── pnpm-workspace.yaml
├── package.json
└── README.md
```

Adjust the structure where necessary, but maintain clear separation between applications, shared packages and smart contracts.

## 1.3 Frontend foundation

Set up:

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Motion Primitives.
- Magic UI.
- Tremor.
- Web3Icons.
- Redux Toolkit.
- RTK Query.

Implement the shared application layout and reusable component foundation.

Create the design tokens from Document 05.

Implement:

- Application shell.
- Navigation.
- Buttons.
- Inputs.
- Cards.
- Tabs.
- Badges.
- Tables.
- Dialogs.
- Toast notifications.
- Loading states.
- Empty states.
- Error states.

The interface must follow the specified Equora visual language.

Do not substitute a generic dashboard template.

## 1.4 Backend foundation

Set up NestJS with:

- Environment configuration.
- Database connection.
- Prisma.
- Global validation.
- Error handling.
- Authentication foundation.
- Authorization guards.
- API versioning.
- Health endpoint.
- Structured logging.

Establish the core modules required by the architecture.

## 1.5 Database

Implement the initial Prisma schema.

At minimum, establish the entities and relationships required for:

- Users.
- Roles.
- Wallets.
- Companies.
- Company members.
- Equity offerings.
- Investor eligibility.
- Subscriptions.
- Holdings projections.
- Orders.
- Trades.
- Blockchain transactions.
- Notifications.
- Audit logs.

Use appropriate indexes, unique constraints, foreign keys and timestamps.

## 1.6 Wallet connection

Integrate `@creit.tech/stellar-wallets-kit`.

Implement:

- Wallet connection.
- Wallet disconnection.
- Network identification.
- Testnet validation.
- Wallet address display.
- Signature-based wallet ownership verification.
- Connection state handling.
- Unsupported network handling.

Use an Equora-branded wallet connection interface.

Wallet connection must not automatically be treated as proof of account ownership.

## 1.7 M1 acceptance criteria

M1 is complete only when:

- [ ] The monorepo installs successfully.
- [ ] Frontend starts successfully.
- [ ] Backend starts successfully.
- [ ] PostgreSQL connection works.
- [ ] Prisma migrations run successfully.
- [ ] Shared design tokens are implemented.
- [ ] Core UI components are reusable.
- [ ] Authentication foundation works.
- [ ] Role-based access foundation works.
- [ ] Wallet connection works on Stellar Testnet.
- [ ] Wallet ownership verification is implemented.
- [ ] Environment variables are documented.
- [ ] No critical build or runtime errors remain.

Run the relevant tests and builds.

Document what was completed and any remaining limitations.

**Do not proceed to M2 until M1 passes its acceptance criteria.**

---

# MILESTONE 2 — COMPANY DISCOVERY AND EQUITY ISSUANCE

## Objective

Implement the issuer and investor experiences required for company discovery, equity offerings, subscriptions and primary-market issuance.

## 2.1 Company discovery

Build the company discovery experience.

Implement:

- Company listing.
- Search.
- Filtering.
- Sector categorization.
- Company cards.
- Company profile pages.
- Offering status.
- Company metadata.

Use the fictional demo companies:

- Astra Robotics.
- Nova Infrastructure.
- Vertex AI.

These are demonstration entities, not real company listings.

## 2.2 Issuer experience

Implement:

- Issuer onboarding.
- Company creation.
- Company profile management.
- Company submission for review.
- Offering creation.
- Offering submission for review.
- Offering status management.
- Fundraising dashboard.

Only authorized issuer accounts may manage their company and offerings.

Administrative review must be represented explicitly.

## 2.3 Equity offerings

An offering should support the required fields from the PRD and architecture.

At minimum:

- Company.
- Offering name.
- Description.
- Share price.
- Total shares offered.
- Funding target.
- Start date.
- End date.
- Offering status.
- Eligibility requirements.

Validate all inputs.

Implement appropriate offering states, including draft, pending review, open, paused, closed and rejected where applicable.

## 2.4 Primary-market subscription

Implement the investor subscription journey.

The investor must be able to:

1. Discover an active offering.
2. Open the offering details.
3. Review the relevant terms and eligibility notice.
4. Enter a subscription quantity.
5. Review the estimated total.
6. Submit the subscription request.
7. Review the prepared transaction.
8. Sign using their connected wallet.
9. Submit the signed transaction.
10. See the verified transaction status.
11. See their resulting demo equity holdings after confirmed issuance.

Do not mark a subscription as completed merely because the frontend submitted a request.

## 2.5 Soroban integration

Implement the required smart contract functionality.

The architecture identifies three logical contract components:

- EquityToken.
- Offering.
- Exchange.

For this milestone, implement the relevant equity-token and offering functionality.

The equity token should follow SEP-41-compatible token behaviour where appropriate.

Implement the necessary:

- Token initialization.
- Token metadata.
- Balance tracking.
- Authorized issuance.
- Transfers.
- Relevant authorization checks.
- Offering subscription/issuance workflow.

Use Stellar Testnet.

Do not assume that backend code can debit an investor's wallet without valid authorization.

Research and implement the appropriate Soroban authorization flow for the selected token and contract design.

The investor must retain control over the required wallet signing operations.

## 2.6 Demo payment asset

Use a clearly labelled demo payment asset.

Do not identify it as official USDC or another real asset without verification.

Document:

- Asset identity.
- Issuer, if applicable.
- Precision.
- Testnet deployment details.
- How demo balances are obtained.

## 2.7 Portfolio

Implement the investor portfolio view.

Show:

- Company.
- Equity token.
- Quantity held.
- Average acquisition price where available.
- Indicative position value where calculable.
- Relevant transaction history.

On-chain balances are authoritative.

Database holdings are projections and must be reconcilable against chain state.

## 2.8 M2 acceptance criteria

- [ ] Companies can be created and reviewed.
- [ ] Company discovery works.
- [ ] Company profiles work.
- [ ] Offerings can be created and reviewed.
- [ ] Active offerings are discoverable.
- [ ] Investors can submit subscriptions.
- [ ] Wallet signing is implemented.
- [ ] Soroban issuance works on Testnet.
- [ ] Confirmed issuance is reflected in the portfolio.
- [ ] Transaction status is verifiable.
- [ ] Demo asset identity is clearly communicated.
- [ ] Failure and pending states are handled.
- [ ] Relevant tests pass.
- [ ] Contract IDs and deployment information are documented.

**Do not proceed to M3 until M2 passes its acceptance criteria.**

---

# MILESTONE 3 — SECONDARY MARKETPLACE AND SETTLEMENT

## Objective

Implement the secondary equity marketplace, order management, matching engine and on-chain trade settlement.

This milestone must deliver the core exchange functionality.

## 3.1 Marketplace discovery

Implement:

- Available equity markets.
- Company market details.
- Current indicative share price.
- Recent trade information where available.
- Market statistics.
- Buy and sell order book.
- Trading activity.

Do not fabricate live market data.

Where no completed trades exist, show an appropriate empty or unavailable state.

## 3.2 Order management

Implement limit buy and limit sell orders for the MVP.

Each order must support the appropriate fields:

- Investor.
- Company/equity token.
- Side.
- Quantity.
- Limit price.
- Remaining quantity.
- Order status.
- Creation timestamp.

Support:

- Creating orders.
- Validating orders.
- Listing user orders.
- Cancelling eligible orders.
- Viewing order status.
- Viewing order history.

## 3.3 Matching engine

Implement price-time priority.

The matching engine must:

- Match compatible buy and sell orders.
- Prioritize the best available price.
- Apply time priority at the same price.
- Support partial fills where feasible.
- Maintain remaining quantities.
- Prevent duplicate matching.
- Prevent concurrent execution of the same order quantity.
- Preserve an auditable record of matches.

A match is not a completed trade.

The system must distinguish:

- Open order.
- Partially filled order.
- Matched execution awaiting settlement.
- Settled trade.
- Failed settlement.
- Cancelled order.

## 3.4 Balance reservations

Prevent users from placing orders that exceed available balances.

For sell orders, reserve the required equity quantity.

For buy orders, reserve the required payment amount.

Implement atomic database operations or suitable locking to avoid concurrent orders reserving the same funds or shares.

The exact reservation and escrow mechanism must align with the Soroban contract authorization model.

Do not assume that a database reservation alone prevents on-chain double spending.

## 3.5 Soroban exchange settlement

Implement the Exchange contract and the necessary settlement logic.

A completed trade must transfer:

- Equity tokens from seller to buyer.
- Payment tokens from buyer to seller.

The settlement must be atomic: either both transfers succeed or neither is finalized.

Implement appropriate authorization for both sides.

Do not create a privileged backend pathway that silently transfers user assets.

The wallet signing and authorization flow must be compatible with the actual contract implementation.

## 3.6 Transaction lifecycle

Implement a clear transaction lifecycle:

```text
PREPARED
   |
AWAITING_SIGNATURE
   |
SUBMITTED
   |
CONFIRMED / FAILED / EXPIRED
```

The application must monitor submitted transactions and verify the result.

Use idempotency and reconciliation to prevent duplicate settlement.

## 3.7 Trading interface

Build the complete trading experience:

- Buy/Sell tabs.
- Limit order form.
- Quantity input.
- Price input.
- Estimated total.
- Available balance or shares.
- Order review.
- Order book.
- Recent activity.
- User's open orders.
- Order cancellation.
- Transaction status.

Show risk and demo-asset notices close to the relevant actions.

## 3.8 M3 acceptance criteria

- [ ] Investors can create buy orders.
- [ ] Investors can create sell orders.
- [ ] Invalid orders are rejected.
- [ ] Balances and quantities are reserved appropriately.
- [ ] Matching follows price-time priority.
- [ ] Partial fills work where implemented.
- [ ] Duplicate execution is prevented.
- [ ] Order cancellation works where permitted.
- [ ] Soroban settlement works on Testnet.
- [ ] Both asset transfers are atomic.
- [ ] Settlement authorization is correct.
- [ ] A match is not incorrectly displayed as a completed trade.
- [ ] Confirmed trades update ownership projections.
- [ ] Failed transactions are handled.
- [ ] Relevant concurrency and integration tests pass.

**Do not proceed to M4 until M3 passes its acceptance criteria.**

---

# MILESTONE 4 — INTEGRATION, TESTING AND DEPLOYMENT

## Objective

Integrate all product modules, verify end-to-end journeys, improve reliability and deploy the MVP.

## 4.1 End-to-end testing

Test the complete investor journey:

1. Register or sign in.
2. Connect a Stellar Testnet wallet.
3. Verify wallet ownership.
4. Discover a company.
5. Open an equity offering.
6. Subscribe.
7. Sign the transaction.
8. Receive demo equity tokens.
9. View the portfolio.
10. Open the secondary marketplace.
11. Create a sell order.
12. Connect a second investor wallet.
13. Create a compatible buy order.
14. Match the orders.
15. Authorize and settle the trade.
16. Verify both balances.
17. Verify the transaction history.

Use at least two independent investor wallets for the trading demonstration.

Test failure paths, including:

- Wallet disconnected.
- Wrong network.
- Rejected signature.
- Insufficient balance.
- Invalid order.
- Expired transaction.
- Failed settlement.
- Duplicate requests.
- Concurrent order attempts.

## 4.2 Security and reliability review

Review:

- Authentication.
- Authorization.
- Wallet verification.
- Input validation.
- Transaction authorization.
- Smart contract access controls.
- Database constraints.
- Idempotency.
- Order matching concurrency.
- Balance reservation.
- Error handling.
- Secret management.
- Audit logs.

Fix critical and high-severity issues before deployment.

## 4.3 Deployment

Deploy:

**Frontend**
- Vercel.

**Backend**
- Railway.

**Database**
- PostgreSQL on Railway or an appropriately configured PostgreSQL service.

**Worker**
- Railway.

**Smart contracts**
- Stellar Testnet.

Configure production-like environment variables without exposing secrets.

Verify that deployed services can communicate successfully.

## 4.4 Documentation

Produce a complete README containing:

- Product overview.
- Architecture.
- Technology stack.
- Repository structure.
- Local setup.
- Environment variables.
- Database setup.
- Migration instructions.
- Frontend commands.
- Backend commands.
- Worker commands.
- Contract build instructions.
- Contract deployment instructions.
- Test instructions.
- Demo instructions.
- Deployment URLs.
- Contract IDs.
- Relevant Testnet transaction hashes.
- Known limitations.

Also provide a clear explanation of the demo-only asset model.

## 4.5 Final acceptance criteria

- [ ] All four milestones are complete.
- [ ] Investor primary-market journey works.
- [ ] Investor secondary-market journey works.
- [ ] Issuer workflow works.
- [ ] Admin review workflow works.
- [ ] Smart contracts are deployed to Stellar Testnet.
- [ ] Contract IDs are documented.
- [ ] End-to-end tests pass.
- [ ] Critical security issues are resolved.
- [ ] Frontend is deployed.
- [ ] Backend is deployed.
- [ ] Database is configured.
- [ ] Worker is operational where required.
- [ ] README is complete.
- [ ] Demo flow is reproducible.
- [ ] Demo-only disclaimers are visible.

---

# 7. UI AND DESIGN IMPLEMENTATION

Document 05 is the source of truth for Equora's visual system.

Implement the following:

- Dark-first visual language.
- Near-black canvas.
- Stepped dark surfaces.
- Lime primary accent.
- Violet data accent.
- Figtree typography.
- Consistent spacing and radius scale.
- Subtle borders.
- Restrained shadows.
- Consistent component states.
- Responsive layouts.
- Clear financial information hierarchy.

Use:

- shadcn/ui for core primitives.
- Motion Primitives for suitable motion.
- Magic UI for restrained visual effects.
- Tremor for standard charts.
- Web3Icons for blockchain-related icons.

Do not use these libraries indiscriminately.

The product must feel like one cohesive platform.

Do not copy Ondo's brand identity. Use its relevant product interaction patterns only.

Do not invent Figma measurements or claim that unverified 3D styles were present in the source.

# 8. DEMO DATA AND USER EXPERIENCE

Use fictional companies:

- Astra Robotics.
- Nova Infrastructure.
- Vertex AI.

Provide realistic but clearly fictional demo data.

Create at least:

- One issuer account.
- One administrator account.
- Two investor accounts.
- Two independently usable investor wallets.

The demo must make it possible to demonstrate:

1. An issuer creating an offering.
2. An administrator reviewing it.
3. An investor subscribing.
4. Equity token issuance.
5. Portfolio ownership.
6. A second investor buying shares.
7. A seller transferring shares through a settled trade.

Never seed demo data in a way that makes it appear to represent real-world company equity or actual securities.

# 9. TESTING REQUIREMENTS

Testing is part of implementation, not a final optional activity.

Use appropriate tests at each layer.

### Frontend

- Component tests.
- Form validation tests.
- State behaviour tests.
- Critical interaction tests.

### Backend

- Unit tests.
- Integration tests.
- API validation tests.
- Authorization tests.
- Idempotency tests.
- Concurrency tests.

### Smart contracts

- Unit tests.
- Authorization tests.
- Transfer tests.
- Issuance tests.
- Settlement tests.
- Failure and rollback tests.

### End-to-end

Test complete primary and secondary market journeys.

Never claim that tests pass unless you actually ran them and inspected their results.

If a test cannot run because of missing infrastructure, explain the limitation and do not report it as passed.

# 10. EXECUTION PROTOCOL

This section governs how you must work.

## 10.1 Work sequentially

Follow this order:

```text
Read all five specification documents
             |
Inspect repository
             |
Milestone 1
             |
Verify M1 acceptance criteria
             |
Milestone 2
             |
Verify M2 acceptance criteria
             |
Milestone 3
             |
Verify M3 acceptance criteria
             |
Milestone 4
             |
Verify final acceptance criteria
             |
Final delivery report
```

Do not implement all milestones at once.

Complete each milestone before proceeding.

## 10.2 At the start of each milestone

Before implementation:

1. State the milestone objective.
2. Identify the relevant specification requirements.
3. Inspect existing code and dependencies.
4. Identify the files and modules that need to change.
5. Identify technical risks.
6. Establish a practical implementation plan.

Then implement the milestone.

## 10.3 During implementation

- Write real, functional code.
- Follow established project conventions.
- Keep modules maintainable.
- Reuse existing components.
- Avoid unnecessary dependencies.
- Avoid placeholder implementations for critical functionality.
- Avoid fake API responses in production application flows.
- Avoid hardcoded success states.
- Avoid silent error suppression.
- Avoid leaving critical TODOs unresolved.
- Keep documentation synchronized with implementation.

If external credentials or infrastructure are unavailable, implement the correct integration boundary, document the limitation and provide a reproducible local or Testnet setup.

## 10.4 After each milestone

You must:

1. Run formatting and lint checks.
2. Run relevant type checks.
3. Run unit tests.
4. Run integration tests where applicable.
5. Run builds.
6. Inspect runtime logs.
7. Verify the acceptance criteria.
8. Fix discovered issues.
9. Update documentation.
10. Produce a milestone completion report.

The report must include:

- What was implemented.
- Important architectural decisions.
- Files/modules created or modified.
- Tests executed.
- Test results.
- Known issues.
- Remaining work.
- Whether the acceptance criteria passed.

Only proceed when the milestone is genuinely complete.

## 10.5 Handling blockers

Do not hide blockers.

If a requirement cannot be implemented as written:

- Explain the technical issue.
- Identify its impact.
- Suggest a practical alternative.
- Preserve the product's core behaviour.
- Record the deviation.

Do not silently remove features or weaken security requirements.

Ask for clarification only when a decision genuinely requires product-owner input. Otherwise, make a reasonable engineering decision and document it.

# 11. NON-NEGOTIABLE ENGINEERING RULES

1. Do not build a frontend-only illusion of a functioning exchange.
2. Do not use mock data as a substitute for critical backend functionality.
3. Do not mark transactions confirmed without verification.
4. Do not treat matched orders as settled trades.
5. Do not allow duplicate settlement.
6. Do not use floating-point arithmetic for authoritative financial calculations.
7. Do not expose private keys or secrets.
8. Do not allow unauthorized issuance.
9. Do not allow unauthorized transfers.
10. Do not bypass wallet authorization.
11. Do not trust database holdings over verified on-chain balances.
12. Do not implement unsupported trading functionality.
13. Do not introduce real-money or real-securities claims.
14. Do not sacrifice correctness for visual polish.
15. Do not sacrifice usability for unnecessary technical complexity.

# 12. DEFINITION OF DONE

Equora is complete only when a user can experience a coherent end-to-end product.

An issuer can create a demo equity offering.

An administrator can review the offering.

An investor can subscribe using a Stellar Testnet wallet and receive demo equity tokens.

The investor can view their holdings.

A shareholder can create a sell order.

Another investor can create a compatible buy order.

The matching engine can identify a valid execution.

The participants can authorize settlement.

Soroban can settle the equity and payment transfers atomically.

The application can verify settlement and reflect the resulting ownership.

The complete journey must be reproducible and documented.

A polished interface without these underlying flows is not a completed Equora MVP.

# 13. FINAL DELIVERY REPORT

At the end of M4, provide a final report with:

1. Product implementation summary.
2. Completed milestones.
3. Frontend deployment URL.
4. Backend deployment URL.
5. Repository URL.
6. Smart contract IDs.
7. Stellar Testnet transaction references.
8. Database and infrastructure details.
9. Test results.
10. Security review summary.
11. Known limitations.
12. Demo instructions.
13. Remaining production-readiness requirements.

Clearly separate:

- Implemented and verified functionality.
- Implemented but not fully verified functionality.
- Deferred functionality.
- Production requirements outside the hackathon MVP.

# 14. YOUR FIRST ACTION

Do not immediately start generating application code.

First:

1. Read all five specification documents completely.
2. Inspect the repository and its current state.
3. Identify any conflicts or missing technical decisions.
4. Summarize your understanding of Equora.
5. Present the proposed implementation plan for M1.
6. Identify any blockers that require a decision.

Then begin **Milestone 1 only**.

Your responsibility is to take Equora from specification to a working, tested and demonstrable product, one milestone at a time.

**Build the actual exchange. Verify every critical flow. Do not confuse generated code with completed engineering.**