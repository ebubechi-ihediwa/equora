/* JSX for generated images (favicon, app icon, link previews). next/og supports a small CSS subset: flexbox, no grid. */
import { BRAND } from './brand-colors';

const LIME = BRAND.lime;
const TILE = BRAND.tile;

/** The three equity bars, drawn as divs so they render crisply at any size. */
export function Bars({ size }: { size: number }) {
  const bar = (w: number) => ({ display: 'flex', width: size * w, height: size * 0.11, borderRadius: size, background: LIME });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: size * 0.1 }}>
      <div style={bar(0.44)} /><div style={bar(0.31)} /><div style={bar(0.44)} />
    </div>
  );
}

/** Square app icon: the bars on the brand tile. */
export function IconArt({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', background: TILE, borderRadius: size * 0.25 }}>
      <Bars size={size} />
    </div>
  );
}

/** 1200×630 link preview shared by Open Graph and Twitter cards. */
export function PreviewArt() {
  const pill = { display: 'flex', padding: '10px 22px', borderRadius: 999, border: `1px solid ${BRAND.line}`, color: BRAND.soft, fontSize: 26 } as const;
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: `radial-gradient(circle at 85% 15%, ${BRAND.glow} 0%, ${BRAND.ink} 55%)`, color: BRAND.text, fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        <Bars size={84} />
        <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, letterSpacing: 12 }}>EQUORA</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', fontSize: 92, fontWeight: 700, lineHeight: 1.04, letterSpacing: -3 }}>Own a piece of</div>
        <div style={{ display: 'flex', fontSize: 92, fontWeight: 700, lineHeight: 1.04, letterSpacing: -3, color: LIME }}>what comes next.</div>
        <div style={{ display: 'flex', marginTop: 26, fontSize: 32, color: BRAND.muted }}>Tokenised equity on Stellar. Your wallet signs every trade.</div>
      </div>
      <div style={{ display: 'flex', gap: 14 }}>
        <div style={pill}>Non-custodial</div><div style={pill}>Settled on-chain</div><div style={pill}>Stellar Testnet demo</div>
      </div>
    </div>
  );
}
