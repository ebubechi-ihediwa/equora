# EQUORA
## Product Requirements Document (PRD)

**Product:** Equora — The Web3 Equity Exchange  
**Version:** 1.0  
**Status:** Initial Product Specification  
**Date:** 21 December 2026  
**Product Type:** Web3 Equity Marketplace  
**Blockchain:** Stellar  
**Smart Contract Platform:** Soroban

---

# 1. Executive Summary

Equora is a Web3 equity marketplace designed to enable investors to discover technology and Web3 companies, participate in equity offerings, acquire tokenized company shares and trade eligible shares through a unified platform.

The platform connects companies seeking equity capital with investors interested in owning a stake in emerging technology businesses.

Equora consists of two primary markets:

1. **Primary Market:** Companies create equity offerings and raise capital by issuing shares to eligible investors.
2. **Secondary Market:** Existing shareholders can list and trade their tokenized equity with other eligible investors.

Stellar provides the underlying blockchain infrastructure for representing share ownership, enforcing transfer permissions and executing transactions through Soroban smart contracts.

Equora's long-term vision is to become the equity market for the Web3 economy.

**Tagline:** Own a piece of what comes next.

## 1.1 Product Vision

Build an accessible, transparent and efficient equity marketplace where investors can discover and participate in the ownership of emerging technology companies.

## 1.2 Product Mission

Simplify how technology companies access equity capital and how eligible investors discover, acquire and trade ownership interests in those companies.

---

# 2. Problem Statement

Early-stage technology and Web3 companies face challenges accessing equity capital and connecting with a broader pool of investors.

Traditional private equity investment processes can be fragmented, administratively intensive and difficult for smaller investors to access.

Investors also face challenges discovering emerging companies, evaluating investment opportunities and accessing liquidity for privately held equity.

Existing blockchain-based asset marketplaces have demonstrated how tokenization can improve asset representation and transfer processes. However, a dedicated marketplace focused on equity ownership in Web3 and technology companies presents an opportunity to bring company discovery, equity issuance and secondary trading into one experience.

Equora aims to address these problems through a unified equity marketplace built on Stellar.

---

# 3. Product Objectives

The primary objectives are:

1. Enable eligible companies to create and publish equity offerings.
2. Allow investors to discover and evaluate listed companies.
3. Enable investors to subscribe to available equity offerings.
4. Represent issued equity through blockchain-based tokens.
5. Provide investors with a portfolio showing their equity holdings.
6. Enable eligible shareholders to buy and sell tokenized equity.
7. Execute secondary-market settlements atomically through Soroban.
8. Provide transparent information about company offerings, ownership and transactions.
9. Establish a foundation that can eventually support a broader Web3 equity ecosystem.

## 3.1 MVP Success Criteria

The MVP will be considered functionally successful when:

- An issuer can create an equity offering.
- An investor can discover and inspect the offering.
- An investor can connect a Stellar wallet.
- An eligible investor can subscribe using testnet payment assets.
- The corresponding demo equity tokens are issued.
- The investor can view their holdings.
- A shareholder can place a sell order.
- Another eligible investor can execute a matching purchase.
- Shares and payment are settled atomically on Stellar Testnet.
- Unauthorized transfers are rejected.
- Transactions can be verified through their Stellar transaction hashes.

---

# 4. Target Users

Equora has three primary user categories.

## 4.1 Investors

Individuals or institutions interested in acquiring equity in technology and Web3 companies.

Investor capabilities:

- Create an account.
- Connect a Stellar wallet.
- Explore companies.
- Discover available equity offerings.
- Review company and offering information.
- Subscribe to equity offerings.
- View portfolio holdings.
- Review transaction history.
- Place buy and sell orders.
- Monitor order status and completed trades.

## 4.2 Issuers

Companies seeking to raise capital by offering equity to eligible investors.

Issuer capabilities:

- Register an account.
- Create and manage a company profile.
- Submit company information.
- Create equity offerings.
- Define offering parameters.
- Monitor subscriptions and fundraising progress.
- View shareholder allocation information.
- Review completed transactions.

For Equora's conceptual product, an issuer must represent a legal company or other eligible issuing entity. A standalone application or product cannot independently issue company equity.

## 4.3 Platform Administrators

Administrators responsible for managing platform activity and reviewing issuer submissions.

Administrator capabilities:

- Review issuer applications.
- Review company profiles.
- Approve or reject demo offerings.
- Manage user access and demo eligibility.
- Monitor transactions.
- Manage platform listings.
- Review platform activity.

Administrative actions must be recorded for auditability.

---

# 5. Core Product Modules

Equora will be organized around the following product modules.

## 5.1 Authentication and Account Management

Users must be able to create and access an Equora account.

Requirements:

- Account registration.
- Login and logout.
- Password recovery.
- Basic user profile management.
- Investor and issuer account roles.
- Session management.
- Wallet association.

Authentication and wallet connection are separate concerns. A connected wallet does not automatically establish an authenticated Equora account.

For the hackathon MVP, authentication and eligibility checks may use simplified demo implementations.

## 5.2 Wallet Integration

Equora will integrate Stellar wallets using:

`@creit.tech/stellar-wallets-kit`

Requirements:

- Display a custom Equora wallet connection modal.
- Support available wallet providers through the SDK.
- Connect and disconnect wallets.
- Retrieve the connected Stellar public key.
- Request transaction signatures.
- Display connection status.
- Display wallet balances where supported.
- Handle rejected signatures and failed connections.
- Prevent transactions from being submitted without the necessary authorization.

The wallet connection experience should be integrated into the overall application rather than appearing as an isolated third-party interface.

## 5.3 Company Discovery

The discovery module enables investors to explore companies listed on Equora.

Each company listing should display relevant information, including:

- Company name.
- Company logo.
- Company description.
- Industry or sector.
- Website.
- Supported blockchain ecosystem or ecosystems.
- Company stage.
- Company valuation, where available and appropriately disclosed.
- Total capital raised, where available.
- Active equity offerings.
- Offering status.

Discovery features:

- Search companies.
- Filter by industry.
- Filter by company stage.
- Filter by offering availability.
- Sort by relevant company information.
- Switch between grid and list layouts.

Company categories may include AI, robotics, infrastructure, fintech, DeFi, gaming, developer tools and other technology sectors.

A company does not need to be built on Stellar to list on Equora. Stellar is the platform's ownership and settlement infrastructure.

## 5.4 Company Profile

Every listed company should have a dedicated profile.

The company profile should contain:

- Company overview.
- Logo and visual identity.
- Description.
- Sector.
- Website and relevant links.
- Founding information.
- Company stage.
- Business model.
- Valuation information, if disclosed.
- Equity offerings.
- Fundraising progress.
- Relevant company updates.

The page should distinguish verified information from information submitted by an issuer.

## 5.5 Equity Offering Management

This module enables issuers to create equity offerings.

An offering should contain:

- Issuing company.
- Offering name.
- Equity class.
- Total shares available.
- Price per share.
- Total offering target.
- Company valuation.
- Percentage of company equity represented by the offering.
- Minimum subscription amount, if applicable.
- Maximum subscription amount, if applicable.
- Offering start date.
- Offering end date.
- Investor eligibility requirements.
- Offering status.

Offering statuses:

- Draft.
- Pending review.
- Open.
- Fully subscribed.
- Closed.
- Paused.
- Rejected.

The platform must validate that offering parameters are internally consistent.

For example, the offering target must reconcile with the number of shares offered and the price per share, subject to the defined share-class and allocation rules.

## 5.6 Primary Market

The primary market allows companies to raise capital by issuing equity.

Investor flow:

1. Discover a company.
2. Open an available equity offering.
3. Review offering information.
4. Connect a wallet.
5. Complete the applicable demo eligibility checks.
6. Enter the subscription amount or number of shares.
7. Review the subscription details.
8. Approve and sign the transaction.
9. Receive the allocated demo equity tokens.
10. View the shares in the portfolio.

Issuer flow:

1. Create an offering.
2. Submit the offering for review.
3. Receive approval in the demo administrative workflow.
4. Publish the offering.
5. Receive subscriptions.
6. Monitor offering progress.
7. Close the offering when appropriate.

The MVP must support one complete subscription and allocation journey.

## 5.7 Existing Equity Tokenization

Equora's conceptual product should support both:

- Newly issued equity.
- Existing company shares represented through tokenization.

For the hackathon MVP, existing-share tokenization will be demonstrated through a simulated issuer verification and share allocation process.

The demonstration must not claim that the test tokens establish legal ownership of real company shares.

A production implementation would require an authoritative share register and appropriate issuer, registrar, custodian and legal arrangements to ensure token balances correspond to legally recognized ownership.

## 5.8 Investor Portfolio

The portfolio module provides investors with an overview of their equity holdings.

Portfolio information should include:

- Total portfolio value, where meaningful.
- Number of companies held.
- Individual equity holdings.
- Company name and logo.
- Share ticker.
- Number of shares.
- Average acquisition price.
- Latest available reference price.
- Holding value.
- Relevant gains or losses, where meaningful.
- Transaction history.

The MVP should prioritize accurate ownership balances and transaction records over sophisticated portfolio analytics.

## 5.9 Secondary Marketplace

The secondary marketplace enables eligible investors to trade their existing tokenized shares.

Core capabilities:

- Browse available equity tokens.
- View company-specific trading pages.
- View share prices.
- Place buy orders.
- Place sell orders.
- View open orders.
- View completed trades.
- Cancel eligible open orders.

The initial exchange will use an off-chain order book with on-chain settlement.

The backend will manage order submission, validation and matching. Soroban will validate and settle matched trades.

### Initial Order Types

The MVP will support:

- Limit buy orders.
- Limit sell orders.

Market orders may be considered if the implementation timeline permits and the execution rules are clearly defined.

### Order Lifecycle

An order may have the following states:

- Open.
- Partially filled.
- Filled.
- Cancelled.
- Rejected.
- Expired.

### Trading Requirements

- Investors cannot sell more shares than they own.
- Investors must satisfy the applicable eligibility rules.
- Buy orders must have sufficient payment balance.
- Sell orders must have sufficient available share balance.
- Matching must respect the defined price and quantity rules.
- A cancelled order must not execute afterward.
- Settlement must be atomic.
- Failed settlement must not result in partial asset delivery.

## 5.10 Trading Interface

Each equity token should have a dedicated market detail page.

The interface should include:

- Company identity.
- Share ticker.
- Current reference price.
- Price change.
- Market statistics.
- Price chart.
- Available market information.
- Order book.
- Recent trades.
- Buy and sell controls.
- Trading eligibility information.
- Relevant risk disclosures.

The trading form should include:

- Buy and Sell tabs.
- Limit order selection.
- Quantity input.
- Price input.
- Estimated total.
- Available balance.
- Order summary.
- Transaction confirmation.

The trading interface should make fees, order details and transaction consequences clear before signing.

## 5.11 Notifications and Transaction History

Users should receive relevant notifications for:

- Successful subscriptions.
- Failed subscriptions.
- Share allocations.
- Order creation.
- Order cancellation.
- Order execution.
- Settlement failures.
- Wallet-related errors.

Transaction history should display:

- Transaction type.
- Company or asset.
- Quantity.
- Price.
- Total value.
- Transaction status.
- Timestamp.
- Stellar transaction hash, where applicable.

---

# 6. Blockchain and Smart Contract Requirements

Equora will use Stellar Testnet and Soroban for the hackathon MVP.

## 6.1 Equity Token Contract

Responsibilities:

- Issue demo equity tokens.
- Maintain token balances.
- Support authorized transfers.
- Enforce eligibility restrictions.
- Prevent unauthorized minting.
- Support relevant share-class identification.

## 6.2 Offering Contract

Responsibilities:

- Register equity offerings.
- Store offering parameters.
- Track offering status.
- Process subscriptions.
- Allocate demo shares.
- Prevent subscriptions to closed or invalid offerings.

## 6.3 Exchange Contract

Responsibilities:

- Validate matched orders.
- Validate ownership and payment availability.
- Enforce applicable transfer permissions.
- Execute share transfers.
- Execute payment transfers.
- Guarantee atomic delivery-versus-payment settlement.

## 6.4 Eligibility Requirements

The demo must implement an eligibility mechanism that prevents unauthorized wallets from receiving or transferring equity tokens.

For the MVP, eligibility can be simulated through an administrator-controlled allowlist.

Real KYC, AML, investor accreditation and jurisdiction-specific regulatory checks are outside the hackathon implementation scope.

## 6.5 Blockchain Transparency

Where appropriate, the application should expose:

- Contract identifiers.
- Transaction hashes.
- Network information.
- Transaction status.
- On-chain ownership information.

All demo transactions must use Stellar Testnet.

---

# 7. Product Navigation and Information Architecture

The application should provide separate but related experiences for investors and issuers.

## 7.1 Investor Navigation

Primary navigation:

- Overview.
- Discover.
- Markets.
- Portfolio.
- Activity.

Account and utility navigation:

- Wallet.
- Notifications.
- Settings.
- Profile.

## 7.2 Issuer Navigation

Primary navigation:

- Overview.
- Company.
- Offerings.
- Investors.
- Transactions.

Account and utility navigation:

- Notifications.
- Settings.
- Profile.

## 7.3 Administrator Navigation

- Overview.
- Users.
- Companies.
- Offerings.
- Transactions.
- Audit activity.

The final navigation structure should be validated against the UI design and implemented consistently.

---

# 8. Non-Functional Requirements

## 8.1 Performance

- Pages should load efficiently.
- API requests should avoid unnecessary duplication.
- Tables and lists should support pagination where appropriate.
- Charts should not block the rendering of essential information.
- Loading, empty and error states must be implemented.

## 8.2 Security

- Validate all inputs on the backend.
- Enforce role-based access control.
- Never expose private keys or wallet secrets.
- Validate wallet signatures and transaction authorization.
- Protect sensitive API routes.
- Prevent unauthorized equity transfers.
- Validate order ownership and available balances.
- Prevent duplicate transaction processing where possible.
- Maintain audit records for important administrative operations.

## 8.3 Reliability

- Handle failed blockchain transactions.
- Handle network interruptions.
- Prevent inconsistent order and settlement states.
- Make transaction status observable.
- Ensure the frontend reflects authoritative transaction outcomes.

## 8.4 Maintainability

- Use modular frontend and backend architecture.
- Maintain shared TypeScript types where appropriate.
- Separate blockchain interactions from business logic.
- Keep smart contracts independently testable.
- Use environment-based configuration.
- Maintain clear API contracts.

## 8.5 Responsive Design

The application must support:

- Desktop.
- Tablet.
- Mobile.

The desktop experience is the primary target for the hackathon demonstration.

Trading tables and order books must remain usable on smaller screens, with appropriate horizontal scrolling, stacking or alternative layouts.

---

# 9. Design and Experience Requirements

The Figma design system analysis is the visual reference for Equora.

The reference is a dark-first fintech/Web3 interface with lime accents, violet data visualization and restrained visual effects.

## 9.1 Brand Colors

Primary:
- Lime: #A7FC00.
- Near-black: #030500.

Supporting:
- Violet: #683FEA.
- Orange: #FF8A00.
- Success: #29B358.
- Error: #BA2543.
- Warning: #EA7E1A.
- Information: #1F81B8.

Surface colors:
- #030500.
- #141414.
- #181818.
- #1D1D1D.
- #343434.

## 9.2 Typography

Primary typeface: Figtree.

Use a consistent typography scale across the application, with special care for financial figures, share prices, percentages and market data.

## 9.3 Component Style

- Card radius: 12px.
- Input and button radii: primarily 8px.
- Pill radius: 100px.
- Common card padding: 20px.
- Common layout gap: 16px.
- Borders: subtle 1px dark-grey borders.
- Shadows: minimal.
- Primary accent: lime.
- Chart accent: violet.

## 9.4 UI Libraries

The implementation will use:

- Next.js.
- Tailwind CSS.
- shadcn/ui.
- Motion Primitives.
- Magic UI.
- Tremor.
- Web3Icons.

shadcn/ui will provide the foundational component structure. Motion Primitives and Magic UI should be used selectively. Tremor will be used for suitable analytical charts.

The design language must remain consistent even when components originate from different libraries.

The detailed design rules will be maintained in Document 5.

## 9.5 Product Reference

Ondo Finance will serve as a UX reference for:

- Asset discovery.
- Company discovery.
- Asset detail pages.
- Trading interfaces.
- Portfolio organization.
- Wallet onboarding.

Ondo's visual identity must not be copied.

The Figma file remains the source of truth for Equora's visual styling.

---

# 10. Technology Requirements

## 10.1 Frontend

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
- Stellar Wallets Kit (`@creit.tech/stellar-wallets-kit`).
- Stellar TypeScript SDK.

## 10.2 Backend

- NestJS.
- TypeScript.
- PostgreSQL.
- Prisma ORM or an agreed equivalent.
- REST API.
- Backend validation and authorization.

## 10.3 Blockchain

- Stellar Testnet.
- Soroban.
- Rust.
- Stellar CLI.
- Soroban SDK.

## 10.4 Infrastructure

- Frontend: Vercel.
- Backend: Railway.
- Database: PostgreSQL hosted through Railway or an appropriately managed PostgreSQL service.

---

# 11. MVP Scope and Prioritization

## P0 — Essential

These capabilities are mandatory for the MVP:

- Application foundation.
- Authentication and role management.
- Wallet connection.
- Company discovery.
- Company profiles.
- Equity offering creation.
- Primary-market subscriptions.
- Equity token issuance.
- Investor portfolio.
- Secondary-market order placement.
- Order matching.
- On-chain settlement.
- Eligibility restrictions.
- Transaction history.

## P1 — Important

- Search and advanced filters.
- Market charts.
- Recent trades.
- Notifications.
- Issuer analytics.
- Administrative review dashboard.
- Responsive refinements.
- Improved error handling.

## P2 — Future Enhancements

- Advanced portfolio analytics.
- Advanced order types.
- Sophisticated charting.
- Multiple share classes.
- Automated corporate actions.
- Secondary-market liquidity tools.
- Real compliance integrations.
- Institutional investor workflows.
- Multi-jurisdiction support.

---

# 12. Explicitly Out of Scope

The following are not part of the hackathon MVP:

- Real-money investment transactions.
- Real legally recognized securities issuance.
- Production securities exchange licensing.
- Real KYC and AML provider integration.
- Real custody and transfer-agent integrations.
- Full regulatory compliance implementation.
- Public-company stock listings.
- Derivatives and margin trading.
- Lending against equity holdings.
- Automated market making.
- Advanced institutional settlement infrastructure.
- Multi-chain settlement.
- Full-scale production liquidity infrastructure.

All equity tokens, company profiles, subscriptions and transactions used in the hackathon demonstration must be clearly identified as simulated.

---

# 13. User Journey Summary

## Investor

1. Visit Equora.
2. Register or log in.
3. Connect a Stellar wallet.
4. Explore companies.
5. Open a company profile.
6. Review an equity offering.
7. Subscribe to the offering.
8. Receive demo equity tokens.
9. View holdings in the portfolio.
10. Open the secondary marketplace.
11. Place a sell order.
12. Receive payment after successful settlement.

## Issuer

1. Register or log in.
2. Create a company profile.
3. Submit company information.
4. Create an equity offering.
5. Submit the offering for review.
6. Publish the approved demo offering.
7. Monitor subscriptions.
8. Review fundraising progress.
9. Monitor equity allocation.

## Secondary-Market Buyer

1. Discover an equity token.
2. Review company and market information.
3. Connect an eligible wallet.
4. Inspect the order book.
5. Place a buy order.
6. Wait for a matching order.
7. Sign the settlement transaction.
8. Receive shares after successful settlement.

---

# 14. MVP Acceptance Criteria

The MVP must pass the following end-to-end checks.

### Issuance

- An issuer can create an offering.
- Invalid offering parameters are rejected.
- An approved offering can be published.
- An eligible investor can subscribe.
- The contract issues the correct demo share allocation.

### Portfolio

- The investor's share balance is displayed correctly.
- Holdings reflect successful allocations.
- Transaction history displays the relevant subscription.

### Trading

- An eligible shareholder can place a sell order.
- An eligible buyer can place a compatible buy order.
- The matching engine identifies compatible orders.
- The exchange contract validates both sides.
- Settlement transfers the payment and shares atomically.
- Failed settlement leaves both sides unchanged.
- Unauthorized transfers are rejected.
- Cancelled orders cannot subsequently execute.

### Wallet

- Wallet connection works.
- Wallet disconnection works.
- The connected public key is displayed correctly.
- Transaction signing is requested from the wallet.
- Rejected signatures are handled correctly.

### Deployment

- Frontend is accessible through Vercel.
- Backend is accessible through Railway.
- Database connectivity works.
- Soroban contracts are deployed to Stellar Testnet.
- Contract IDs and transaction hashes are documented.
- Setup instructions are available in the repository.

---

# 15. Product Constraints and Assumptions

1. Equora is initially a hackathon demonstration, not a production securities venue.
2. Only actual company equity is within the product's investment-instrument scope.
3. All hackathon equity tokens represent simulated ownership.
4. Companies can originate from any supported blockchain ecosystem.
5. Stellar is used for the platform's ownership representation and settlement.
6. The initial order book is off-chain.
7. Final trade settlement is performed on-chain.
8. Investor eligibility is simulated through an allowlist.
9. The application will initially support a limited number of demo companies.
10. The initial implementation will prioritize one complete primary-to-secondary market journey over feature breadth.

---

# 16. Future Product Direction

Beyond the MVP, Equora aims to become a dedicated equity marketplace for the Web3 economy.

Potential future capabilities include:

- Broader issuer onboarding.
- Institutional investor access.
- Real-world issuer and registrar integrations.
- Legally compliant equity tokenization.
- Expanded secondary-market infrastructure.
- Corporate actions and shareholder governance.
- Cross-border investor access where permitted.
- Additional liquidity and settlement infrastructure.

These capabilities require separate legal, operational and technical validation before production implementation.

---

# 17. Definition of Success

Equora's hackathon MVP succeeds when it demonstrates a complete and verifiable equity investment lifecycle:

**Company offering → Investor subscription → Equity issuance → Portfolio ownership → Secondary-market order → On-chain settlement.**

The application should demonstrate that Stellar and Soroban can support the ownership and settlement layer of a unified Web3 equity marketplace, while delivering a coherent and usable financial product experience.

**Equora — Own a piece of what comes next.**