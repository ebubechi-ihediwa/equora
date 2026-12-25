// @vitest-environment node
// Vendored registry components (components/magicui, components/motion-primitives) are excluded; we only ever pass them token colours.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** Documented exception: `themeColor` in app/layout.tsx must be a literal (Next metadata cannot read CSS variables).
 * Guards the design tokens against drift from Design Language §3. Components must use tokens, not raw hex. */
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)?.[1]?.toLowerCase();

describe('design tokens match the spec', () => {
  it.each([
    ['color-brand', '#a7fc00'], ['color-accent', '#683fea'], ['color-orange', '#ff8a00'],
    ['color-canvas', '#030500'], ['color-surface-sidebar', '#0f1012'], ['color-surface-card', '#141517'], ['color-surface-raised', '#1a1c1f'],
    ['color-border', '#2a2d31'], ['color-fg', '#ffffff'], ['color-fg-secondary', '#b3b4b3'], ['color-fg-muted', '#838383'],
    ['color-success', '#29b358'], ['color-danger', '#ba2543'], ['color-warning', '#ea7e1a'], ['color-info', '#1f81b8'],
    ['color-brand-tile', '#1c2a00'], ['color-on-brand', '#030500'],
  ])('%s = %s', (name, hex) => expect(token(name)).toBe(hex));
  it('keeps the full lime tint (10) and shade (10) ramps', () => {
    expect([...css.matchAll(/--color-brand-(\d00|50):/g)]).toHaveLength(10);
    expect([...css.matchAll(/--color-brand-shade-\d+:/g)]).toHaveLength(10);
  });
  it('uses the spec radius scale 4/6/8/12/16/100', () => {
    for (const r of ['4px', '6px', '8px', '12px', '16px', '100px']) expect(css).toContain(`: ${r};`);
  });
  it('uses Figtree as the only application typeface', () => {
    expect(css).toMatch(/--font-sans:\s*'Figtree Variable'/); expect(css).not.toMatch(/Inter/);
  });
  it('components never hard-code raw hex colours', () => {
    const root = fileURLToPath(new URL('..', import.meta.url));
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) { if (!['node_modules', '.next', 'test', 'magicui', 'motion-primitives'].includes(e.name)) walk(p); continue; }
        if (!/\.(tsx?|css)$/.test(e.name) || e.name === 'globals.css' || e.name === 'brand-colors.ts' || /\.test\./.test(e.name)) continue;
        readFileSync(p, 'utf8').split('\n').forEach((line, i) => { if (/#[0-9a-fA-F]{6}\b/.test(line) && !line.includes('themeColor')) offenders.push(`${relative(root, p)}:${i + 1}`); });
      }
    };
    for (const d of ['app', 'components', 'features', 'lib', 'providers', 'store']) walk(join(root, d));
    expect(offenders).toEqual([]);
  });
});
