'use client';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { AreaChart } from '@/components/charts/area-chart';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Field } from '@/components/ui/label';
import { Input, UnitInput } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { SearchInput } from '@/components/ui/search-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/sonner';
import { DemoNotice } from '@/components/shared/demo-notice';
import { CardSkeleton, EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { Stat } from '@/components/shared/stat';
import { Wordmark } from '@/components/shared/logo';

const STATUSES = ['DRAFT', 'PENDING_REVIEW', 'OPEN', 'PAUSED', 'CLOSED', 'REJECTED', 'AWAITING_SIGNATURE', 'SUBMITTED', 'CONFIRMED', 'FAILED', 'PARTIALLY_FILLED', 'MATCHED', 'SETTLED'];
const SWATCHES = ['brand', 'brand-tile', 'accent', 'orange', 'canvas', 'surface-sidebar', 'surface-card', 'surface-raised', 'border', 'success', 'danger', 'warning', 'info'];

/** Internal component gallery: every primitive and every state, for design review (Design Language §15 checklist). */
export default function DesignGallery() {
  const [q, setQ] = useState('');
  return (
    <main id="main" className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-10">
      <Wordmark />
      <PageHeader title="Design system" description="Component and state reference. Values below are for layout review only — they are not market data." />

      <section className="flex flex-col gap-3"><h2 className="text-heading-s font-medium">Colour tokens</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {SWATCHES.map((s) => (<div key={s} className="flex flex-col gap-1.5"><div className="h-12 rounded-md border border-border" style={{ background: `var(--color-${s})` }} /><span className="text-micro text-fg-tertiary">{s}</span></div>))}
        </div>
      </section>

      <section className="flex flex-col gap-3"><h2 className="text-heading-s font-medium">Buttons</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button><Button variant="app">In-app action</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button><Button variant="danger">Danger</Button>
          <Button loading>Loading</Button><Button disabled>Disabled</Button><Button size="sm">Small</Button><Button size="lg">Large</Button>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-3"><h2 className="text-heading-s font-medium">Inputs</h2>
          <Field id="a" label="Email" hint="We'll never share it."><Input id="a" placeholder="you@company.com" /></Field>
          <Field id="b" label="Quantity" error="Must be a whole number."><Input id="b" invalid defaultValue="1.5" /></Field>
          <Field id="c" label="Limit price" hint="Per share"><UnitInput id="c" unit="DUSD" placeholder="0.00" /></Field>
          <Field id="d" label="Disabled"><Input id="d" disabled value="Not editable" readOnly /></Field>
          <SearchInput value={q} onChange={setQ} placeholder="Search companies" />
          <Select><SelectTrigger aria-label="Sector"><SelectValue placeholder="Select sector" /></SelectTrigger><SelectContent><SelectItem value="ai">AI</SelectItem><SelectItem value="rb">Robotics</SelectItem></SelectContent></Select>
        </div>
        <div className="flex flex-col gap-3"><h2 className="text-heading-s font-medium">Status badges</h2>
          <div className="flex flex-wrap gap-2">{STATUSES.map((s) => <StatusBadge key={s} status={s} />)}</div>
          <Badge tone="brand">Brand</Badge>
          <h2 className="mt-4 text-heading-s font-medium">Progress</h2><Progress value={62} label="Funding progress" />
          <h2 className="mt-4 text-heading-s font-medium">Tabs</h2>
          <Tabs defaultValue="buy"><TabsList className="w-full"><TabsTrigger value="buy">Buy</TabsTrigger><TabsTrigger value="sell">Sell</TabsTrigger></TabsList><TabsContent value="buy"><DemoNotice compact /></TabsContent><TabsContent value="sell"><DemoNotice compact /></TabsContent></Tabs>
        </div>
      </section>

      <section className="flex flex-col gap-3"><h2 className="text-heading-s font-medium">Cards & stats</h2>
        <div className="grid gap-4 sm:grid-cols-3"><Stat label="Shares held" value="1,250" /><Stat label="Position value" value="12,500.00 DUSD" hint="Indicative" /><Card><CardTitle>Card</CardTitle><CardDescription>12px radius, 20px padding, 1px border.</CardDescription></Card></div>
      </section>

      <section className="flex flex-col gap-3"><h2 className="text-heading-s font-medium">Table (tabular numerals, right-aligned amounts)</h2>
        <Table><THead><Tr><Th>Order</Th><Th numeric>Quantity</Th><Th numeric>Price (DUSD)</Th><Th>Status</Th></Tr></THead>
          <TBody><Tr><Td>Sell</Td><Td numeric>1,000</Td><Td numeric>10.5000000</Td><Td><StatusBadge status="OPEN" /></Td></Tr><Tr><Td>Buy</Td><Td numeric>250</Td><Td numeric>10.4000000</Td><Td><StatusBadge status="MATCHED" /></Td></Tr></TBody></Table>
      </section>

      <section className="grid gap-4 md:grid-cols-2"><div className="flex flex-col gap-3"><h2 className="text-heading-s font-medium">States</h2>
        <EmptyState title="Empty" description="Nothing here yet." action={<Button size="sm">Primary next step</Button>} />
        <ErrorState message="The API could not be reached." onRetry={() => toast.error('Retrying…')} />
        <LoadingState /><CardSkeleton /><Skeleton className="h-8" />
      </div>
        <div className="flex flex-col gap-3"><h2 className="text-heading-s font-medium">Chart (empty & populated)</h2>
          <AreaChart ariaLabel="Empty chart" unit="DUSD" data={[]} />
          <AreaChart ariaLabel="Sample chart" unit="DUSD" data={[{ label: 'Mon', value: 10 }, { label: 'Tue', value: 12 }, { label: 'Wed', value: 11 }, { label: 'Thu', value: 14 }]} />
          <p className="text-label text-fg-muted">Sample values for layout review only.</p>
        </div>
      </section>

      <section className="flex flex-wrap gap-3"><h2 className="w-full text-heading-s font-medium">Overlays</h2>
        <Dialog><DialogTrigger asChild><Button variant="secondary"><Search aria-hidden /> Open dialog</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Dialog</DialogTitle><DialogDescription>12px radius, overlay shadow.</DialogDescription></DialogHeader><DemoNotice /></DialogContent></Dialog>
        <Button variant="secondary" onClick={() => toast.success('Wallet verified')}>Success toast</Button>
        <Button variant="secondary" onClick={() => toast.error('Rejected in wallet')}>Error toast</Button>
      </section>
    </main>
  );
}
