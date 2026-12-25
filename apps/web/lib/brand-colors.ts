/**
 * Raw brand colours for surfaces that render outside the page and so cannot read CSS variables: generated icons and
 * share images (next/og) and the web manifest. Keep these in step with the tokens in app/globals.css. This is the only
 * file besides globals.css allowed to hold hex colours (see test/tokens.test.ts).
 */
export const BRAND = {
  lime: '#a7fc00', tile: '#1c2a00', canvas: '#030500', glow: '#1d2e00', ink: '#060700',
  line: '#2a2c30', text: '#ffffff', soft: '#c9ccd1', muted: '#a3a7ae',
} as const;
