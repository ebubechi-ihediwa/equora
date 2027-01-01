import type { CompanyProfile } from '@equora/shared';

/** Fictional profiles for the three seeded demo companies. Names, people, rounds and figures are invented. */
export const DEMO_PROFILES: Record<string, CompanyProfile> = {
  'astra-robotics': {
    tagline: 'Autonomous picking robots for mid-size warehouses',
    headquarters: 'Rotterdam, Netherlands', employees: 64,
    founders: [
      { name: 'Mira Voss', role: 'Co-founder & CEO', bio: 'Former robotics lead at a European logistics group. Shipped three generations of warehouse automation.' },
      { name: 'Daniel Okafor', role: 'Co-founder & CTO', bio: 'Computer-vision researcher. Built the grasp-planning stack used across the Astra fleet.' },
      { name: 'Lena Brandt', role: 'COO', bio: 'Scaled field operations at two hardware start-ups, from pilot sites to 40 live warehouses.' },
    ],
    rounds: [
      { date: '2021-06', round: 'Pre-seed', amountUsd: 1_200_000, lead: 'Northwind Angels' },
      { date: '2022-09', round: 'Seed', amountUsd: 4_500_000, lead: 'Harbor Ventures' },
      { date: '2024-03', round: 'Series A', amountUsd: 12_000_000, lead: 'Meridian Capital' },
    ],
    useOfProceeds: [{ label: 'Hardware & manufacturing', pct: 40 }, { label: 'Engineering', pct: 30 }, { label: 'Sales & deployment', pct: 20 }, { label: 'Working capital', pct: 10 }],
    metrics: [
      { label: 'Robots deployed', value: '320', hint: 'across 41 sites' }, { label: 'Annual recurring revenue', value: '$6.8M' },
      { label: 'Gross margin', value: '58%' }, { label: 'Net revenue retention', value: '124%' }, { label: 'Monthly burn', value: '$410K' }, { label: 'Runway', value: '26 months' },
    ],
    revenue: [{ period: 'Q1 24', usdK: 780 }, { period: 'Q2 24', usdK: 940 }, { period: 'Q3 24', usdK: 1130 }, { period: 'Q4 24', usdK: 1390 }, { period: 'Q1 25', usdK: 1580 }, { period: 'Q2 25', usdK: 1810 }],
    milestones: [
      { date: '2021-06', title: 'Company founded', detail: 'First picking prototype demonstrated to a pilot customer.' },
      { date: '2022-11', title: 'First commercial deployment', detail: 'Ten robots live in a 12,000 m² fulfilment centre.' },
      { date: '2024-03', title: 'Series A closed', detail: '$12M to scale manufacturing and open a second assembly line.' },
      { date: '2025-02', title: '300th robot shipped', detail: 'Fleet passes 300 units across 41 customer sites.' },
    ],
  },
  'nova-infrastructure': {
    tagline: 'Modular energy and data capacity, deployed in weeks',
    headquarters: 'Lisbon, Portugal', employees: 28,
    founders: [
      { name: 'Tomás Reis', role: 'Co-founder & CEO', bio: 'Infrastructure engineer who led edge-site rollouts for a telecom operator.' },
      { name: 'Aiyana Clarke', role: 'Co-founder & Chief Engineer', bio: 'Power-systems specialist. Designed the containerised battery and compute module.' },
    ],
    rounds: [
      { date: '2022-05', round: 'Pre-seed', amountUsd: 800_000, lead: 'Atlantic Seed Fund' },
      { date: '2023-10', round: 'Seed', amountUsd: 3_200_000, lead: 'Greenline Partners' },
    ],
    useOfProceeds: [{ label: 'Module production', pct: 45 }, { label: 'Engineering', pct: 25 }, { label: 'Site development', pct: 20 }, { label: 'Working capital', pct: 10 }],
    metrics: [
      { label: 'Modules installed', value: '17' }, { label: 'Contracted capacity', value: '38 MW' },
      { label: 'Annual recurring revenue', value: '$1.9M' }, { label: 'Signed pipeline', value: '$7.4M' }, { label: 'Monthly burn', value: '$190K' }, { label: 'Runway', value: '19 months' },
    ],
    revenue: [{ period: 'Q1 24', usdK: 120 }, { period: 'Q2 24', usdK: 190 }, { period: 'Q3 24', usdK: 260 }, { period: 'Q4 24', usdK: 340 }, { period: 'Q1 25', usdK: 410 }, { period: 'Q2 25', usdK: 520 }],
    milestones: [
      { date: '2022-05', title: 'Company founded', detail: 'Module design validated in a six-month field trial.' },
      { date: '2023-04', title: 'First module energised', detail: 'A 2 MW container goes live at a regional data site.' },
      { date: '2023-10', title: 'Seed round closed', detail: '$3.2M to start serial production.' },
      { date: '2025-01', title: 'Second production line', detail: 'Output rises to four modules a month.' },
    ],
  },
  'vertex-ai': {
    tagline: 'Decision-support models for freight and supply chains',
    headquarters: 'Toronto, Canada', employees: 212,
    founders: [
      { name: 'Priya Natarajan', role: 'Co-founder & CEO', bio: 'Operations-research PhD. Previously ran forecasting at a global shipping company.' },
      { name: 'Marcus Lindqvist', role: 'Co-founder & Chief Scientist', bio: 'Machine-learning researcher focused on planning under uncertainty.' },
      { name: 'Hannah Osei', role: 'CFO', bio: 'Former investment banker; led two growth rounds and a debt facility.' },
    ],
    rounds: [
      { date: '2020-08', round: 'Seed', amountUsd: 3_000_000, lead: 'Lakeshore Ventures' },
      { date: '2021-11', round: 'Series A', amountUsd: 16_000_000, lead: 'Quanta Growth' },
      { date: '2023-06', round: 'Series B', amountUsd: 48_000_000, lead: 'Summit Equity' },
    ],
    useOfProceeds: [{ label: 'Research & models', pct: 35 }, { label: 'Go-to-market', pct: 30 }, { label: 'Cloud & data', pct: 20 }, { label: 'General & admin', pct: 15 }],
    metrics: [
      { label: 'Enterprise customers', value: '86' }, { label: 'Annual recurring revenue', value: '$31M' },
      { label: 'Gross margin', value: '74%' }, { label: 'Net revenue retention', value: '131%' }, { label: 'Monthly burn', value: '$2.3M' }, { label: 'Runway', value: '31 months' },
    ],
    revenue: [{ period: 'Q1 24', usdK: 4400 }, { period: 'Q2 24', usdK: 5100 }, { period: 'Q3 24', usdK: 5900 }, { period: 'Q4 24', usdK: 6800 }, { period: 'Q1 25', usdK: 7600 }, { period: 'Q2 25', usdK: 8500 }],
    milestones: [
      { date: '2020-08', title: 'Company founded', detail: 'First route-planning model deployed with a pilot carrier.' },
      { date: '2021-11', title: 'Series A closed', detail: '$16M to build the enterprise platform.' },
      { date: '2023-06', title: 'Series B closed', detail: '$48M, with the first customers in Europe and Asia.' },
      { date: '2025-03', title: '85th enterprise customer', detail: 'Platform now plans more than 1.2M shipments a week.' },
    ],
  },
  'stellar-toolkit': {
    tagline: 'Typed building blocks for Stellar developers',
    repoUrl: 'https://github.com/example/stellar-toolkit',
    license: 'MIT',
    tokenPromise: 'A supporter token shows that you backed Stellar Toolkit. It is not equity: it gives no ownership of the project, no vote and no income, and it may never be worth anything. Your money goes straight to the maintainers.',
    founders: [
      { name: 'Ada Okafor', role: 'Lead maintainer', bio: 'Builds and reviews the core library.' },
      { name: 'Tunde Bello', role: 'Maintainer', bio: 'Docs, examples and releases.' },
    ],
    metrics: [{ label: 'GitHub stars', value: '1,240' }, { label: 'Weekly downloads', value: '8.3k' }],
    milestones: [
      { date: '2026-09', title: 'v1.0 released', detail: 'Stable API for accounts and payments.' },
      { date: '2026-12', title: 'Soroban helpers', detail: 'Typed contract clients.' },
    ],
    rounds: [],
    revenue: [],
    useOfProceeds: [],
  },
};
