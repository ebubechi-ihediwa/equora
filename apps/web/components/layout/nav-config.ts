import { Activity, Building2, CandlestickChart, Compass, Landmark, Layers, LayoutDashboard, PieChart, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { Role } from '@equora/shared';

export interface NavItem { label: string; href: string; icon: LucideIcon }

/**
 * Route groups cannot share URLs, so investor routes live at the root (/overview …) while issuer and admin
 * areas are prefixed (/issuer/…, /admin/…). Items are added as their pages ship — no links to missing pages.
 */
export const NAV: Record<'INVESTOR' | 'ISSUER' | 'ADMIN', NavItem[]> = {
  INVESTOR: [
    { label: 'Overview', href: '/overview', icon: LayoutDashboard },
    { label: 'Discover', href: '/discover', icon: Compass },
    { label: 'Markets', href: '/markets', icon: CandlestickChart },
    { label: 'Portfolio', href: '/portfolio', icon: PieChart },
    { label: 'Activity', href: '/activity', icon: Activity },
    { label: 'Real assets', href: '/real-assets', icon: Landmark },
  ],
  ISSUER: [
    { label: 'Overview', href: '/issuer/overview', icon: LayoutDashboard },
    { label: 'Companies', href: '/issuer/companies', icon: Building2 },
    { label: 'Offerings', href: '/issuer/offerings', icon: Layers },
  ],
  ADMIN: [{ label: 'Overview', href: '/admin/overview', icon: ShieldCheck }],
};

export const areaForRoles = (roles: readonly Role[]): keyof typeof NAV =>
  roles.includes('ADMIN') ? 'ADMIN' : roles.includes('ISSUER') && !roles.includes('INVESTOR') ? 'ISSUER' : 'INVESTOR';
