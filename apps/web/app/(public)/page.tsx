import { Audience } from '@/features/landing/audience';
import { Bento } from '@/features/landing/bento';
import { Contracts } from '@/features/landing/contracts';
import { FinalCta } from '@/features/landing/final-cta';
import { Issuers } from '@/features/landing/issuers';
import { Hero } from '@/features/landing/hero';
import { Lifecycle } from '@/features/landing/lifecycle';
import { Trust } from '@/features/landing/trust';
import { VerifyBand } from '@/features/landing/verify-band';

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Bento />
      <Audience />
      <VerifyBand />
      <div className="pt-20"><Lifecycle /></div>
      <Contracts />
      <Issuers />
      <Trust />
      <FinalCta />
    </>
  );
}
