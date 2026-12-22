# EQUORA — DESIGN LANGUAGE AND RULES

**Document:** 05 of 06  
**Version:** 1.0  
**Date:** 21 December 2026  
**Product:** Equora — The Web3 Equity Exchange  
**Status:** Design implementation specification

---

## 1. Purpose

This document defines the visual language, interface rules, design tokens, component behaviour and implementation standards for Equora.

It translates the supplied Figma design-system analysis into practical frontend rules for the Equora product.

The Figma source is a visual reference, not an existing Equora design. It contains TBS, Trendx and StableBlocks interfaces rather than an equity-exchange product. It does not provide complete designs for Equora's company equity offerings, share-price pages, order books, trading forms or portfolio holdings.

Consequently, this document distinguishes between:

- **Observed:** Directly measured or visually identified in the Figma analysis.
- **Approximate:** A reasonable interpretation where exact layer assignments or measurements could not be confirmed.
- **Recommended:** A design decision introduced specifically to complete Equora's product experience.
- **Unverified:** A detail the source did not establish.

The design implementation must preserve this distinction. Do not present recommendations as original Figma specifications.

## 2. Design Direction

### 2.1 Core visual identity

Equora should feel like a premium financial technology platform built for modern technology companies and investors.

The interface should communicate:

- Financial credibility and trust.
- Precision and transparency.
- Modern technology and infrastructure.
- Clear financial information.
- A restrained but distinctive Web3 identity.

### 2.2 Visual principles

1. **Dark-first interface:** Use a near-black canvas with progressively lighter surfaces.
2. **Controlled colour:** Lime is the primary brand accent. Violet supports data visualisation and secondary emphasis.
3. **Information clarity:** Financial values, ownership, transaction states and risks must be easy to understand.
4. **Subtle depth:** Use surface contrast and borders rather than excessive shadows.
5. **Consistent geometry:** Maintain a controlled spacing, radius and typography system.
6. **Functional motion:** Animations should communicate state changes or improve navigation, not distract from financial information.
7. **Trust before decoration:** Important financial information and risk notices must never be hidden behind visual effects.

## 3. Colour System

### 3.1 Primary brand colours

| Token | Hex | Usage |
|---|---|---|
| Primary / Brand | `#A7FC00` | Primary accent, active navigation, progress, key icons |
| Primary Tint 01 | `#FBFFF2` | Light brand tint |
| Primary Tint 02 | `#F6FFE5` | Light brand tint |
| Primary Tint 03 | `#EDFECC` | Light brand tint |
| Primary Tint 04 | `#E5FEB3` | Light brand tint |
| Primary Tint 05 | `#DCFE99` | Light brand tint |
| Primary Tint 06 | `#D3FE80` | Light brand tint |
| Primary Tint 07 | `#CAFD66` | Light brand tint |
| Primary Tint 08 | `#C1FD4D` | Light brand tint |
| Primary Tint 09 | `#B9FD33` | Light brand tint |
| Primary Tint 10 | `#B0FC19` | Light brand tint |
| Primary Shade 01 | `#9FEF00` | Darker brand emphasis |
| Primary Shade 02 | `#96E300` | Darker brand emphasis |
| Primary Shade 03 | `#86CA00` | Darker brand emphasis |
| Primary Shade 04 | `#75B000` | Darker brand emphasis |
| Primary Shade 05 | `#649700` | Darker brand emphasis |
| Primary Shade 06 | `#537E00` | Darker brand emphasis |
| Primary Shade 07 | `#436500` | Darker brand emphasis |
| Primary Shade 08 | `#324C00` | Darker brand emphasis |
| Primary Shade 09 | `#213200` | Darker brand emphasis |
| Primary Shade 10 | `#111900` | Darker brand emphasis |

The primary brand colour is observed in the Figma variables. The complete tint and shade ramps should be retained as design tokens.

### 3.2 Supporting accent colours

| Token | Hex | Usage |
|---|---|---|
| Complementary / Purple | `#683FEA` | Charts and secondary emphasis |
| Purple Tint 01 | `#E8E2FC` | Soft chart/data emphasis |
| Purple Tint 02 | `#D9CFFA` | Soft chart/data emphasis |
| Purple Tint 03 | `#C3B2F7` | Chart fills and secondary data |
| Complementary / Orange | `#FF8A00` | Warning-related emphasis and chart series |
| Orange Tint 01 | `#FBECE4` | Soft warning background |
| Orange Tint 02 | `#F0BC9F` | Soft warning emphasis |

**Rule:** Violet should not compete with lime for primary actions. Keep violet primarily for data visualisation and secondary emphasis.

### 3.3 Neutral palette

| Token | Hex | Usage |
|---|---|---|
| Neutral Black | `#030500` | Main application canvas |
| Neutral White | `#FFFFFF` | Primary text and selected surfaces |
| 3% Black | `#F8F8F7` | Light neutral |
| 5% Black | `#F2F3F2` | Light neutral |
| 8% Black | `#EBEBEB` | Light neutral |
| 10% Black | `#E6E6E5` | Light neutral |
| 15% Black | `#D9DAD9` | Light neutral |
| 20% Black | `#CDCDCC` | Light neutral |
| 30% Black | `#B3B4B3` | Secondary text |
| 40% Black | `#A5A5A5` | Tertiary text |
| 50% Black | `#838383` | Muted text |
| 60% Black | `#616161` | Disabled or low-emphasis text |
| 70% Black | `#4A4A4A` | Dark neutral |
| 75% Black | `#343434` | Default border |
| 80% Black | `#1D1D1D` | Raised surface |
| 90% Black | `#141414` | Dark surface |
| 95% Black | `#0D0D0D` | Deep surface |

Additional observed raw fills:

- `#181818`: frequently used dark fill.
- `#1C2A00`: dark-lime background for icon tiles.
- `#313131`, `#323232` and `#272727`: near-duplicate border/stroke colours.

For Equora, consolidate near-duplicate border colours into the default border token unless a specific component requires a documented exception.

### 3.4 Recommended semantic tokens

The following assignments translate the source palette into an Equora interface. Some surface assignments are approximate because the source analysis could not establish the exact canvas/sidebar/card mapping for every layer.

| Semantic token | Value | Confidence |
|---|---|---|
| `background-canvas` | `#030500` | Observed/recommended mapping |
| `background-sidebar` | `#141414` | Approximate |
| `surface-card` | `#181818` | Approximate |
| `surface-raised` | `#1D1D1D` | Observed token |
| `border-default` | `#343434` | Observed |
| `text-primary` | `#FFFFFF` | Observed |
| `text-secondary` | `#B3B4B3` | Observed |
| `text-tertiary` | `#A5A5A5` | Observed |
| `text-muted` | `#838383` | Observed |
| `text-disabled` | `#616161` | Observed |
| `brand` | `#A7FC00` | Observed |
| `brand-tile` | `#1C2A00` | Observed |
| `on-brand` | `#030500` | Observed |
| `accent` | `#683FEA` | Observed |

### 3.5 System colours

| State | Colour | Hex |
|---|---|---|
| Success | Green | `#29B358` |
| Error / Danger | Red | `#BA2543` |
| Warning / Pending | Orange | `#EA7E1A` |
| Information | Blue | `#1F81B8` |

Apply system colours consistently:

- Green: successful transactions, open funding, confirmed states.
- Orange: pending review, pending transactions and processing.
- Red: declined applications, failed transactions and errors.
- Blue: informational notices and neutral system guidance.

Never rely on colour alone to communicate a state. Pair it with a label or icon.

## 4. Typography

### 4.1 Typeface

**Primary typeface: Figtree**

Use Figtree throughout the Equora application.

The analysis identified Figtree as the working typeface in the sampled screens. Inter appears in the source's style collection but is rarely used in the sampled interface. Do not introduce Inter as a second application typeface unless the design is explicitly revised.

### 4.2 Font weights

Use:

- Regular (400): body text, descriptions and supporting information.
- Medium (500): navigation, labels and secondary headings.
- SemiBold (600): section headings, card titles and important values.
- Bold (700): use sparingly for major emphasis where required.

### 4.3 Typography scale

Use the observed Figtree Web scale as the primary reference.

| Role | Size / line height | Weight |
|---|---|---|
| Display XL | 60px / auto | Medium |
| Display L | 48px / auto | Medium |
| Heading XL | 36px / 24px* | Medium |
| Heading L | 32px / 30px* | Medium |
| Heading M | 26px / 30px | Medium |
| Heading S | 22px / 26px | Medium |
| Body L | 18px / 30px | Regular |
| Body | 16px / 24px | Regular |
| Body Compact | 15px / 24px | Regular |
| Body Small | 14px / 24px | Regular |
| Caption | 14px / 18px | Regular |
| Small Label | 13px / 18px | Regular |
| Micro Label | 12px / 18px | Regular |

*The source contains some unusual line-height values, including line heights smaller than font sizes. These should not be copied blindly. Validate them visually and correct them where necessary.

### 4.4 Typography rules

- Use sentence case for headings, labels and navigation.
- Use white for primary text.
- Use `#B3B4B3` for secondary text.
- Use `#A5A5A5` and `#838383` for tertiary information.
- Avoid unnecessary uppercase labels.
- Maintain clear distinction between financial values and their labels.
- Use tabular numerals for financial tables and price columns as an Equora implementation recommendation, even though the source did not confirm tabular numeral settings.

### 4.5 Financial formatting

Follow the source's observed conventions unless a product-specific requirement overrides them.

- Prefix currencies with their currency symbol.
- Use thousands separators.
- Show two decimal places for financial totals.
- Round target values where appropriate.
- Use whole-number percentages in summary views.
- Use `k` abbreviations only on chart axes and compact KPI tiles.
- Pair counts with a descriptive unit, such as `8 investors`.
- Use DD-MM-YYYY as the initial display convention.

Financial amounts must be formatted consistently across company profiles, offering cards, portfolios, order books and transaction history.

The formatting layer must not change the underlying precision of financial calculations.

## 5. Gradients and Visual Effects

### 5.1 Gradients identified in the source

The Figma analysis identified these gradient definitions:

| Gradient | Stops | Original context |
|---|---|---|
| Ring Gradient | `#A94DFF` to `#450769` | Ring and donut charts |
| TX Gradient | `#D4F36B` at 0% and 38%, `#A47CF3` at 76%, `#683FEA` at 100% | Data/visual treatment |
| LP Gradient | `#86CA00` at 0%, `#FFB61D` at 56%, `#683FEA` at 100% | Data/visual treatment |
| App Store Gradient | `#17C9FB` to `#1A74E8` | App store treatment |
| Fade | `#453676` at 0% opacity to `#A94DFF` and `#683FEA` at 1% opacity | Fade effect |
| Landing Accent | `#A7FC00`, `#D1F261` at 16%, `#0F1703` at 29%, `#683FEA` at 100% | Landing-page accent |

The source did not establish gradient angles or handle positions. Do not claim exact angles are part of the original system.

### 5.2 Equora gradient rules

Recommended usage:

- Use the lime-to-dark-to-violet landing accent sparingly on marketing surfaces.
- Use the ring gradient for suitable circular data visualisations.
- Use TX and LP gradients only where their colour transitions improve the meaning of the data.
- Keep the main application interface predominantly flat and dark.
- Do not apply gradients to every card, button or background.
- Avoid using gradients behind dense financial tables or trading forms.

### 5.3 Shadows and blur

The source contains very few meaningful interface shadows.

Design rules:

- Use stepped surfaces and borders to create depth.
- Use a subtle shadow only where elevation is necessary, such as menus and floating overlays.
- Do not use heavy shadows on every card.
- Do not introduce glassmorphism as a default visual treatment.
- Use ambient glow sparingly and only where it supports a deliberate visual hierarchy.

The observed subtle shadow token is approximately `#101828` at 5% opacity, offset `(0, 1)` with a 2px blur.

## 6. 3D Assets and Imagery

### 6.1 What the source establishes

The sampled Figma frames did not contain verified 3D renders, hero images or video. The report identified company logos, partner logos, avatars, project thumbnails and a dashboard mockup.

The Moodboard and Icons sections were not visually inspected. Therefore, the absence of 3D assets in the sampled frames does not prove that the entire Figma file contains none.

### 6.2 Equora imagery direction — recommendation

The following is a new Equora art-direction recommendation, not a recovered Figma specification.

Equora may use restrained 3D imagery to communicate technology, infrastructure and ownership.

Suitable visual subjects could include:

- Abstract geometric representations of equity and ownership.
- Metallic or glass-like architectural structures.
- Abstract network and infrastructure forms.
- Minimal representations of robotics, AI and industrial technology.
- Company-specific visual assets on issuer profile pages.

### 6.3 3D asset rules

If 3D assets are introduced:

1. Use a consistent material and lighting language.
2. Prefer dark, controlled environments.
3. Use lime as a restrained highlight rather than covering the entire object.
4. Use violet as a secondary lighting or data accent.
5. Avoid cartoonish, overly playful or generic crypto imagery.
6. Avoid excessive reflections, bloom and particle effects.
7. Keep 3D assets out of dense financial tables and transaction-critical screens.
8. Optimize assets for loading performance and mobile devices.
9. Provide static fallbacks where animated or interactive 3D is not essential.

### 6.4 Company imagery

Company profiles should prioritize real issuer-provided identity assets:

- Company logo.
- Company name.
- Sector.
- Short company description.
- Company website or verified external links.
- Relevant company imagery where available.

Do not generate fake company logos or imply that demo companies are real businesses.

## 7. Layout and Spacing

### 7.1 Spacing scale

Use the following spacing values as the standard system:

`4, 6, 8, 10, 12, 16, 24`

Use these values consistently. Avoid arbitrary spacing values unless a component has a documented reason.

### 7.2 Card geometry

Observed/recommended base treatment:

- Card radius: 12px.
- Typical card padding: 20px.
- Typical internal gap: 16px.
- Border: 1px solid `#343434`.
- Background: `#181818` or another appropriate dark surface.

### 7.3 Radius scale

Use the controlled radius scale:

`4px, 6px, 8px, 12px, 16px, 100px`

| Radius | Recommended use |
|---|---|
| 4px | Small controls and compact elements |
| 6px | Small component corners |
| 8px | Inputs and buttons |
| 12px | Cards and dialogs |
| 16px | Larger visual containers |
| 100px | Pills, chips and circular elements |

### 7.4 Application shell

The application should use a consistent shell across authenticated pages.

Recommended desktop structure:

- Persistent left navigation.
- Main content region.
- Optional right-side contextual panel for trading or detail workflows.
- Consistent page title and subtitle placement.
- Responsive collapse behaviour for smaller screens.

The exact shell dimensions must be validated against the Equora implementation; the source report does not establish a complete Equora layout.

## 8. Component Design Rules

Use shadcn/ui as the component foundation and restyle it to match the Equora tokens.

### 8.1 Buttons

Three main button treatments:

**Primary**
- Lime background.
- Near-black text.
- Used for the most important action.

**In-app primary action**
- White background where appropriate.
- Dark text.
- Used for prominent application actions where the source's button hierarchy calls for it.

**Secondary**
- Transparent or dark surface.
- 1px border.
- White or muted text.

Button rules:

- Maintain clear hover, focus, disabled and loading states.
- Avoid multiple competing primary buttons in one section.
- Do not use violet as the default primary button colour.
- Ensure keyboard focus is visible.

### 8.2 Inputs

- Dark surface.
- 1px border.
- 8px radius.
- White input text.
- Muted placeholder text.
- Clear focus state.
- Explicit error and disabled states.

Financial inputs must include labels and clear currency or unit context.

### 8.3 Cards

- Dark surface.
- 12px radius.
- 20px padding.
- 1px border.
- Minimal or no shadow.
- Consistent title, description and action placement.

Use collapsible cards for secondary dashboard content where this improves information density.

### 8.4 Status badges

Status badges must use semantic colours and descriptive labels.

Examples:

- Funding open.
- Funding paused.
- Funding closed.
- Pending approval.
- Confirmed.
- Failed.
- Cancelled.

A badge must never rely on colour alone.

### 8.5 Tables

Tables are important to Equora because the product contains financial and ownership data.

Rules:

- Use compact, readable column headers.
- Use muted text for headers and primary text for values.
- Right-align financial amounts.
- Use tabular numerals for prices and quantities.
- Maintain consistent row heights.
- Provide empty, loading and error states.
- Support horizontal overflow on narrow screens rather than clipping important data.
- Keep important actions accessible without overcrowding the table.

### 8.6 Charts

Use Tremor for standard line, area, bar and donut charts, with custom styling.

Recommended chart palette:

| Series | Colour |
|---|---|
| Chart 1 | `#A7FC00` |
| Chart 2 | `#683FEA` |
| Chart 3 | `#FF8A00` |
| Chart 4 | `#C3B2F7` |

Custom SVG or a suitable chart library may be used for gauges, ring progress, radar charts and other unsupported visualisations.

Charts must include clear labels, units, time ranges and empty states. Do not use colour as the only way to distinguish series.

### 8.7 Icons

Use Web3Icons for supported blockchain and Web3 ecosystem symbols.

Use a consistent icon size and stroke/fill treatment. Avoid mixing unrelated icon families within the same interface.

## 9. Equora-Specific Product Patterns

The following components are product-specific recommendations. They are not existing components confirmed in the supplied Figma source.

### 9.1 Company discovery card

Each card should clearly communicate:

- Company identity and logo.
- Company name.
- Sector.
- Short description.
- Offering status.
- Share price or offering price where relevant.
- Funding target and progress where relevant.
- A clear action to view the company.

Do not overload the card with every financial metric.

### 9.2 Equity offering card

Show:

- Offering name.
- Issuing company.
- Offering status.
- Share price.
- Target raise.
- Amount raised.
- Funding progress.
- Relevant eligibility notice.
- Action to view or subscribe.

### 9.3 Company detail page

The company detail page should organize:

- Company overview.
- Business description.
- Sector and company metadata.
- Equity information.
- Active offerings.
- Relevant financial disclosures.
- Ownership and trading information where available.

Clearly distinguish demo information from verified company information.

### 9.4 Trading panel

Use a clear, persistent trading panel on desktop where appropriate.

It should contain:

- Buy and Sell tabs.
- Market or Limit order selection, where supported.
- Quantity.
- Price for limit orders.
- Estimated total.
- Available balance or shares.
- Order review.
- Primary action.
- Transaction and risk notice.

For the MVP, only implement the order types supported by the build specification. Do not visually advertise unsupported order types.

### 9.5 Order book

The order book should prioritize:

- Buy and sell sides.
- Price.
- Quantity.
- Order depth where available.
- Spread.
- Last traded price.

Use a clear visual distinction between buy and sell sides without making the interface excessively colourful.

### 9.6 Portfolio holdings

Portfolio views should distinguish:

- Company.
- Shares held.
- Average acquisition price.
- Current indicative price, if available.
- Position value.
- Unrealized gain or loss, if calculated.
- Relevant transaction history.

Do not imply a live market price where no active market data exists.

### 9.7 Transaction states

Transaction interfaces must distinguish:

- Awaiting signature.
- Submitted.
- Pending confirmation.
- Confirmed.
- Failed.
- Expired.

A matched order must not be presented as a completed trade until on-chain settlement has been confirmed.

## 10. Motion and Interaction

Use Motion Primitives and Motion where they improve the experience.

Recommended motion:

- Subtle hover transitions.
- Navigation transitions.
- Dialog and drawer entrance/exit.
- Loading and progress feedback.
- Order submission feedback.
- Chart transitions where they remain readable.

Rules:

1. Motion must not delay financial actions.
2. Avoid unnecessary looping animations in authenticated product screens.
3. Avoid large movement on data-heavy pages.
4. Respect reduced-motion preferences.
5. Never use animation as the only indication of a transaction state.
6. Provide immediate feedback when an action is submitted.

## 11. Ondo UX Reference

Ondo is a product UX reference only. Its brand identity must not be copied.

Patterns worth adapting:

- Asset and company discovery with filters.
- Status indicators for open and paused assets.
- Collapsible bordered cards.
- Sticky trading panels.
- Clear buy/sell controls.
- Risk notices placed close to important actions.
- Clear asset detail pages.

Do not copy Ondo's logo, brand pairing, typography identity or distinctive visual styling.

Equora's visual identity remains based on the dark-first Figma palette, Figtree typography and lime primary accent.

## 12. Responsive Design

The supplied report did not establish a verified mobile layout for all relevant product screens. The following are implementation requirements for Equora.

Desktop:
- Persistent navigation.
- Multi-column dashboards.
- Side-by-side company and trading information where useful.
- Full order book and financial tables.

Tablet:
- Collapsible navigation.
- Reduced dashboard columns.
- Reflowed trading panels.
- Carefully managed table overflow.

Mobile:
- Compact navigation.
- Single-column content.
- Full-width primary actions where appropriate.
- Trading controls optimized for touch.
- Horizontally scrollable tables where necessary.
- No clipped financial values or hidden risk notices.

Test the interface at common mobile widths, including 390px, and verify actual layouts rather than assuming desktop components will scale automatically.

## 13. Accessibility and Trust

- Maintain readable contrast.
- Provide keyboard navigation.
- Use visible focus states.
- Label all form fields.
- Provide accessible names for icon-only actions.
- Pair semantic colours with text.
- Ensure financial values remain readable at smaller widths.
- Make errors actionable and specific.
- Place eligibility and risk notices close to the actions they qualify.
- Never use visual styling to imply regulatory approval, guaranteed returns or real-world share ownership where those claims are not established.

The hackathon product must clearly state that demo tokens do not represent legally recognized ownership in real companies or real securities.

## 14. Frontend Implementation Standards

### 14.1 Design tokens

Create centralized CSS variables or Tailwind theme tokens for:

- Brand colours.
- Neutral palette.
- Semantic system colours.
- Surface colours.
- Borders.
- Text colours.
- Typography.
- Spacing.
- Radii.
- Shadows.
- Chart colours.

Do not scatter raw hex values throughout components.

### 14.2 Component architecture

Create reusable components for:

- Buttons.
- Inputs.
- Selects.
- Tabs.
- Dialogs.
- Toasts.
- Badges.
- Cards.
- Avatars.
- Tables.
- Progress indicators.
- Tooltips.
- Navigation.
- Empty states.
- Loading states.
- Error states.

Build Equora-specific components on top of these primitives.

### 14.3 Consistency

- Use one source of truth for design tokens.
- Avoid one-off styling unless justified.
- Do not introduce new colours without documenting their purpose.
- Do not introduce arbitrary radius or spacing values.
- Keep interaction states consistent across the application.
- Review every new component against this document.

## 15. Design Quality Checklist

Before a page or component is considered complete, verify:

- [ ] The dark-first visual language is consistent.
- [ ] Figtree is used throughout the interface.
- [ ] Lime is reserved for primary brand emphasis.
- [ ] Violet is primarily used for data and secondary emphasis.
- [ ] Surface hierarchy is clear.
- [ ] Borders and radii follow the design system.
- [ ] Typography hierarchy is consistent.
- [ ] Financial values are formatted consistently.
- [ ] Tables remain readable and responsive.
- [ ] Buttons and inputs have all necessary states.
- [ ] Status colours have semantic meaning.
- [ ] Loading, empty, error and success states exist.
- [ ] Risk and eligibility notices are visible.
- [ ] Motion is restrained and functional.
- [ ] Mobile layouts have been tested.
- [ ] No unsupported product functionality is advertised.
- [ ] Demo-only equity and payment assets are clearly identified.

## 16. Source Limitations and Open Design Decisions

The Figma analysis is not a complete Equora product design. It did not establish:

- Equora-specific company discovery cards.
- Equity offering cards.
- Share-price detail pages.
- Order books.
- Buy and sell trading forms.
- Complete portfolio holdings screens.
- Verified mobile layouts for all product flows.
- A confirmed 3D asset system.
- Exact gradient angles and handle positions.
- Exact semantic assignments for every dark surface.

These areas must be designed during implementation using the visual rules in this document and the product requirements in the PRD.

Do not invent source measurements or claim that a proposed Equora component already exists in the Figma file.

## 17. Final Design Principle

Equora should look and behave like a serious financial technology product—not a generic crypto dashboard.

Its visual identity should be recognizable through its dark surfaces, Figtree typography, restrained lime accent, precise financial presentation and disciplined use of colour.

Every interface decision should reinforce clarity, credibility and confidence in the ownership and trading experience.